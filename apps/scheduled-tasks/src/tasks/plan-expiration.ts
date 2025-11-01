import { EMPTY_UUID } from "@boost/config";
import { knex } from "@boost/db";
import {
  PlanExpirationDigestEmail,
  type PlanExpirationDigestEmailProps,
  type PlanExpirationDigestEntry,
  renderEmail,
} from "@boost/emails";
import { logger } from "@boost/logger";
import type { TenantPaymentCurrent } from "@boost/types";
import { getAdminEmails } from "../lib/admin";
import { getBaseConfig } from "../lib/config";
import { sendEmail } from "../lib/email";
import { StorageService } from "../lib/storage";
import { diffInDays, formatDateKey, toIsoForKey } from "../lib/time";

const EXPIRATION_BUCKETS = [
  { key: "next7Days", upperBound: 7 },
  { key: "next30Days", upperBound: 30 },
  { key: "next60Days", upperBound: 60 },
] as const;

type ExpirationBucketKey = (typeof EXPIRATION_BUCKETS)[number]["key"];

type ExpirationTenant = Pick<
  TenantPaymentCurrent,
  | "id"
  | "display_name"
  | "plan"
  | "state"
  | "billing_email"
  | "subscription_id"
  | "current_period_end"
  | "trial_end"
>;

interface ExpirationAccumulator {
  nonPilot: Record<ExpirationBucketKey, PlanExpirationDigestEntry[]>;
  pilot: Record<ExpirationBucketKey, PlanExpirationDigestEntry[]>;
}

function createAccumulator(): ExpirationAccumulator {
  return {
    nonPilot: {
      next7Days: [],
      next30Days: [],
      next60Days: [],
    },
    pilot: {
      next7Days: [],
      next30Days: [],
      next60Days: [],
    },
  };
}

function resolveBucket(daysUntilExpiry: number): ExpirationBucketKey | null {
  if (daysUntilExpiry < 0) return null;
  const bucket = EXPIRATION_BUCKETS.find((candidate) => daysUntilExpiry <= candidate.upperBound);
  return bucket ? bucket.key : null;
}

function buildEntry(tenant: ExpirationTenant, expiresOn: Date, daysUntilExpiry: number) {
  return {
    tenantId: tenant.id,
    tenantName: tenant.display_name,
    plan: tenant.plan,
    state: tenant.state,
    billingEmail: tenant.billing_email,
    subscriptionId: tenant.subscription_id,
    expiresOn: expiresOn.toISOString(),
    daysUntilExpiry,
  } satisfies PlanExpirationDigestEntry;
}

function sortBuckets(accumulator: ExpirationAccumulator) {
  const compare = (a: PlanExpirationDigestEntry, b: PlanExpirationDigestEntry) =>
    a.daysUntilExpiry - b.daysUntilExpiry;

  EXPIRATION_BUCKETS.forEach(({ key }) => {
    accumulator.nonPilot[key].sort(compare);
    accumulator.pilot[key].sort(compare);
  });
}

function computeTotals(accumulator: ExpirationAccumulator) {
  return EXPIRATION_BUCKETS.reduce(
    (total, { key }) => total + accumulator.nonPilot[key].length + accumulator.pilot[key].length,
    0
  );
}

export async function runPlanExpirationTask() {
  const config = getBaseConfig();
  const storage = new StorageService(config.bucketName, config.region);
  const db = knex();
  const now = new Date();

  const tenants = (await db<ExpirationTenant>("tenant_payment_current")
    .whereNot("id", EMPTY_UUID)
    .andWhere("state", "active")
    .select(
      "id",
      "display_name",
      "plan",
      "state",
      "billing_email",
      "subscription_id",
      "current_period_end",
      "trial_end"
    )) as ExpirationTenant[];

  const accumulator = createAccumulator();

  for (const tenant of tenants) {
    const isPilot = tenant.plan === "pilot";
    const targetDate = isPilot ? tenant.trial_end : tenant.current_period_end;
    if (!targetDate) continue;

    const expiresOn = new Date(targetDate);
    const daysUntilExpiry = diffInDays(expiresOn, now);
    const bucketKey = resolveBucket(daysUntilExpiry);
    if (!bucketKey) continue;

    const entry = buildEntry(tenant, expiresOn, daysUntilExpiry);

    if (isPilot) {
      accumulator.pilot[bucketKey].push(entry);
    } else {
      accumulator.nonPilot[bucketKey].push(entry);
    }
  }

  sortBuckets(accumulator);

  const totalMatches = computeTotals(accumulator);
  const key = `plan-expiration/${toIsoForKey(now)}.json`;
  const outputLocation = await storage.putJson(key, {
    generatedAt: now.toISOString(),
    stage: config.stage,
    nonPilot: accumulator.nonPilot,
    pilot: accumulator.pilot,
  });

  logger.info({
    message: "Evaluated tenant plan expirations",
    totalMatches,
    outputKey: key,
    outputLocation,
  });

  if (totalMatches === 0) {
    return { ok: true, totalMatches, outputLocation } as const;
  }

  const emailProps: PlanExpirationDigestEmailProps = {
    generatedAt: now.toISOString(),
    stage: config.stage,
    reportDate: now.toISOString(),
    storageLocation: outputLocation,
    nonPilot: accumulator.nonPilot,
    pilot: accumulator.pilot,
  };

  const { html, text } = await renderEmail(PlanExpirationDigestEmail(emailProps));

  const adminEmails = await getAdminEmails();
  await sendEmail({
    to: adminEmails,
    subject: `Plan expiration digest (${formatDateKey(now)})`,
    html,
    text,
    resendApiKey: config.resendApiKey,
  });

  return { ok: true, totalMatches, outputLocation } as const;
}
