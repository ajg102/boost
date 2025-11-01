import { EMPTY_UUID } from "@boost/config";
import { knex } from "@boost/db";
import {
  WeeklyActivityEventStat,
  WeeklyActivitySummaryEmail,
  type WeeklyActivitySummaryEmailProps,
  type WeeklyActivityTenantSummary,
  renderEmail,
} from "@boost/emails";
import { logger } from "@boost/logger";
import type { TenantPaymentCurrent } from "@boost/types";
import { getAdminEmails } from "../lib/admin";
import { getBaseConfig } from "../lib/config";
import { sendEmail } from "../lib/email";
import { StorageService } from "../lib/storage";
import { formatDateKey, toIsoForKey } from "../lib/time";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type TenantInfo = Pick<TenantPaymentCurrent, "id" | "display_name" | "plan" | "state">;

interface EventRow {
  tenant_id: string;
  name: string;
  events_last_7: number;
  events_last_30: number;
}

function ensureTenantSummary(map: Map<string, WeeklyActivityTenantSummary>, tenant: TenantInfo) {
  if (!map.has(tenant.id)) {
    map.set(tenant.id, {
      tenantId: tenant.id,
      tenantName: tenant.display_name,
      plan: tenant.plan,
      state: tenant.state,
      journeysStarted: { last7: 0, last30: 0 },
      journeysCompleted: { last7: 0, last30: 0 },
      events: { last7: [], last30: [] },
    });
  }
  return map.get(tenant.id)!;
}

function mapEventRecord(record: Record<string, number>, limit = 10) {
  return Object.entries(record)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function accumulateEvents(
  summaries: Map<string, WeeklyActivityTenantSummary>,
  global7: Record<string, number>,
  global30: Record<string, number>,
  rows: EventRow[]
) {
  rows.forEach((row) => {
    const summary = summaries.get(row.tenant_id);
    if (!summary) return;

    if (row.events_last_7 > 0) {
      summary.events.last7.push({ name: row.name, count: row.events_last_7 });
      global7[row.name] = (global7[row.name] ?? 0) + row.events_last_7;
    }

    if (row.events_last_30 > 0) {
      summary.events.last30.push({ name: row.name, count: row.events_last_30 });
      global30[row.name] = (global30[row.name] ?? 0) + row.events_last_30;
    }
  });
}

export async function runWeeklyActivitySummaryTask() {
  const config = getBaseConfig();
  const storage = new StorageService(config.bucketName, config.region);
  const db = knex();

  const now = new Date();
  const weekStart = new Date(now.getTime() - 7 * MS_PER_DAY);
  const monthStart = new Date(now.getTime() - 30 * MS_PER_DAY);

  const tenants = (await db<TenantPaymentCurrent>("tenant_payment_current")
    .whereNot("id", EMPTY_UUID)
    .select("id", "display_name", "plan", "state")) as TenantInfo[];

  const tenantMap = new Map(tenants.map((tenant) => [tenant.id, tenant] as const));
  const summaries = new Map<string, WeeklyActivityTenantSummary>();
  tenants.forEach((tenant) => ensureTenantSummary(summaries, tenant));

  const startedRows = await db("journey_session")
    .select("tenant_id")
    .select(
      db.raw("SUM(CASE WHEN started_at >= ? THEN 1 ELSE 0 END) AS started_last_7", [weekStart])
    )
    .select(
      db.raw("SUM(CASE WHEN started_at >= ? THEN 1 ELSE 0 END) AS started_last_30", [monthStart])
    )
    .where("tenant_id", "!=", EMPTY_UUID)
    .andWhere("started_at", ">=", monthStart)
    .groupBy("tenant_id");

  startedRows.forEach((row: any) => {
    const tenant = tenantMap.get(row.tenant_id);
    if (!tenant) return;
    const summary = ensureTenantSummary(summaries, tenant);
    summary.journeysStarted.last7 += Number(row.started_last_7 ?? 0);
    summary.journeysStarted.last30 += Number(row.started_last_30 ?? 0);
  });

  const completedRows = await db("journey_session")
    .select("tenant_id")
    .select(
      db.raw("SUM(CASE WHEN completed_at >= ? THEN 1 ELSE 0 END) AS completed_last_7", [weekStart])
    )
    .select(
      db.raw("SUM(CASE WHEN completed_at >= ? THEN 1 ELSE 0 END) AS completed_last_30", [
        monthStart,
      ])
    )
    .where("tenant_id", "!=", EMPTY_UUID)
    .whereNotNull("completed_at")
    .andWhere("completed_at", ">=", monthStart)
    .groupBy("tenant_id");

  completedRows.forEach((row: any) => {
    const tenant = tenantMap.get(row.tenant_id);
    if (!tenant) return;
    const summary = ensureTenantSummary(summaries, tenant);
    summary.journeysCompleted.last7 += Number(row.completed_last_7 ?? 0);
    summary.journeysCompleted.last30 += Number(row.completed_last_30 ?? 0);
  });

  const eventRows = (await db("metrics_event")
    .select("tenant_id", "name")
    .select(db.raw("SUM(CASE WHEN ts >= ? THEN 1 ELSE 0 END) AS events_last_7", [weekStart]))
    .select(db.raw("SUM(CASE WHEN ts >= ? THEN 1 ELSE 0 END) AS events_last_30", [monthStart]))
    .where("tenant_id", "!=", EMPTY_UUID)
    .andWhere("ts", ">=", monthStart)
    .groupBy("tenant_id", "name")) as EventRow[];

  const globalEvents7: Record<string, number> = {};
  const globalEvents30: Record<string, number> = {};

  accumulateEvents(summaries, globalEvents7, globalEvents30, eventRows);

  summaries.forEach((summary) => {
    summary.events.last7 = mapEventRecord(
      summary.events.last7.reduce<Record<string, number>>(
        (accumulator, event: WeeklyActivityEventStat) => {
          const count = accumulator[event.name] ?? 0;
          accumulator[event.name] = count + event.count;
          return accumulator;
        },
        {}
      ),
      5
    );

    summary.events.last30 = mapEventRecord(
      summary.events.last30.reduce<Record<string, number>>(
        (accumulator, event: WeeklyActivityEventStat) => {
          const count = accumulator[event.name] ?? 0;
          accumulator[event.name] = count + event.count;
          return accumulator;
        },
        {}
      ),
      5
    );
  });

  const tenantSummaries = Array.from(summaries.values()).sort((a, b) =>
    a.tenantName.localeCompare(b.tenantName)
  );

  const globalJourneys = tenantSummaries.reduce(
    (acc, summary) => {
      acc.started.last7 += summary.journeysStarted.last7;
      acc.started.last30 += summary.journeysStarted.last30;
      acc.completed.last7 += summary.journeysCompleted.last7;
      acc.completed.last30 += summary.journeysCompleted.last30;
      return acc;
    },
    {
      started: { last7: 0, last30: 0 },
      completed: { last7: 0, last30: 0 },
    }
  );

  const reportPayload = {
    generatedAt: now.toISOString(),
    stage: config.stage,
    weekStart: weekStart.toISOString(),
    monthStart: monthStart.toISOString(),
    global: {
      journeysStarted: globalJourneys.started,
      journeysCompleted: globalJourneys.completed,
      events: {
        last7: mapEventRecord(globalEvents7, 10),
        last30: mapEventRecord(globalEvents30, 10),
      },
    },
    tenants: tenantSummaries,
  } satisfies Omit<WeeklyActivitySummaryEmailProps, "storageLocation">;

  const key = `weekly-activity-summary/${toIsoForKey(now)}.json`;
  const outputLocation = await storage.putJson(key, reportPayload);

  const emailPayload: WeeklyActivitySummaryEmailProps = {
    ...reportPayload,
    storageLocation: outputLocation,
  };

  const { html, text } = await renderEmail(WeeklyActivitySummaryEmail(emailPayload));

  const adminEmails = await getAdminEmails();
  await sendEmail({
    to: adminEmails,
    subject: `Weekly activity digest (${formatDateKey(now)})`,
    html,
    text,
    resendApiKey: config.resendApiKey,
  });

  logger.info({
    message: "Generated weekly tenant activity summary",
    tenantCount: tenantSummaries.length,
    outputKey: key,
    outputLocation,
  });

  return { ok: true, tenantCount: tenantSummaries.length, outputLocation } as const;
}
