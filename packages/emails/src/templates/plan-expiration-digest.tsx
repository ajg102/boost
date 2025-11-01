import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
  pixelBasedPreset,
} from "@react-email/components";
import { clsx } from "clsx";

export interface PlanExpirationDigestEntry {
  tenantId: string;
  tenantName: string;
  plan: string;
  state: string;
  billingEmail?: string | null;
  subscriptionId?: string | null;
  expiresOn: string;
  daysUntilExpiry: number;
}

export interface PlanExpirationDigestEmailProps {
  generatedAt: string;
  stage: string;
  reportDate: string;
  storageLocation: string;
  nonPilot: {
    next7Days: PlanExpirationDigestEntry[];
    next30Days: PlanExpirationDigestEntry[];
    next60Days: PlanExpirationDigestEntry[];
  };
  pilot: {
    next7Days: PlanExpirationDigestEntry[];
    next30Days: PlanExpirationDigestEntry[];
    next60Days: PlanExpirationDigestEntry[];
  };
}

function formatDate(input: string) {
  const date = new Date(input);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatExpiresLabel(entry: PlanExpirationDigestEntry) {
  const dateLabel = formatDate(entry.expiresOn);
  if (entry.daysUntilExpiry <= 0) {
    return `${dateLabel} (expired)`;
  }
  if (entry.daysUntilExpiry === 1) {
    return `${dateLabel} (in 1 day)`;
  }
  return `${dateLabel} (in ${entry.daysUntilExpiry} days)`;
}

function renderEntries(entries: PlanExpirationDigestEntry[]) {
  if (!entries.length) {
    return <Text className="text-sm text-muted-foreground">No tenants in this window.</Text>;
  }

  return (
    <table className="w-full border-collapse" cellPadding={0} cellSpacing={0} role="presentation">
      <thead>
        <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
          <th className="pb-2">Tenant</th>
          <th className="pb-2">Plan</th>
          <th className="pb-2">State</th>
          <th className="pb-2">Expires</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={entry.tenantId} className="border-t border-gray-200 align-top">
            <td className="py-3 pr-3">
              <Text className="text-sm font-medium text-foreground mb-1">{entry.tenantName}</Text>
              <Text className="text-xs text-muted-foreground mb-0">ID: {entry.tenantId}</Text>
              {entry.billingEmail ? (
                <Text className="text-xs text-muted-foreground mb-0">
                  Billing: {entry.billingEmail}
                </Text>
              ) : null}
              {entry.subscriptionId ? (
                <Text className="text-xs text-muted-foreground mb-0">
                  Subscription: {entry.subscriptionId}
                </Text>
              ) : null}
            </td>
            <td className="py-3 pr-3">
              <Text className="text-sm text-foreground mb-0">{entry.plan}</Text>
            </td>
            <td className="py-3 pr-3">
              <Text
                className={clsx(
                  "text-xs font-semibold uppercase tracking-wide",
                  entry.state === "active" ? "text-emerald-600" : "text-amber-600"
                )}
              >
                {entry.state}
              </Text>
            </td>
            <td className="py-3">
              <Text className="text-sm text-foreground mb-0">{formatExpiresLabel(entry)}</Text>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderBucket(title: string, description: string, entries: PlanExpirationDigestEntry[]) {
  return (
    <Section className="mb-6">
      <Heading className="text-base text-primary mb-1">{title}</Heading>
      <Text className="text-sm text-muted-foreground mb-3">{description}</Text>
      {renderEntries(entries)}
    </Section>
  );
}

function totalEntries(groups: PlanExpirationDigestEmailProps["nonPilot"]) {
  return groups.next7Days.length + groups.next30Days.length + groups.next60Days.length;
}

export const PlanExpirationDigestEmail = ({
  generatedAt,
  stage,
  reportDate,
  storageLocation,
  nonPilot,
  pilot,
}: PlanExpirationDigestEmailProps) => {
  const totalNonPilot = totalEntries(nonPilot);
  const totalPilot = totalEntries(pilot);

  return (
    <Html>
      <Tailwind config={{ presets: [pixelBasedPreset] }}>
        <Head />
        <Preview>
          {`Plan expiration digest – ${totalNonPilot + totalPilot} tenants approaching renewal`}
        </Preview>
        <Body className="bg-[#f6f4ee] font-sans">
          <Container className="bg-white my-8 max-w-3xl rounded-xl p-8 shadow-sm">
            <Heading className="text-2xl font-semibold text-primary mb-2">
              Plan expiration digest
            </Heading>
            <Text className="text-sm text-muted-foreground mb-6">
              Generated {formatDate(generatedAt)} • Stage: {stage} • Snapshot:{" "}
              {formatDate(reportDate)}
            </Text>

            <Section className="bg-[#f8f1de] rounded-lg p-5 mb-8">
              <Row>
                <Column>
                  <Heading className="text-base text-primary mb-2">Summary</Heading>
                  <Text className="text-sm text-foreground mb-1">
                    {totalNonPilot} non-pilot tenant{totalNonPilot === 1 ? "" : "s"}
                  </Text>
                  <Text className="text-sm text-foreground mb-0">
                    {totalPilot} trial tenant{totalPilot === 1 ? "" : "s"}
                  </Text>
                </Column>
                <Column align="right">
                  <Text className="text-xs text-muted-foreground mb-0">Report archived at:</Text>
                  <Text className="text-xs text-primary break-all mb-0">{storageLocation}</Text>
                </Column>
              </Row>
            </Section>

            <Section className="mb-8">
              <Heading className="text-xl text-primary mb-4">Non-pilot plans</Heading>
              {renderBucket(
                "Expiring in the next 7 days",
                "Time-sensitive renewals that need immediate attention.",
                nonPilot.next7Days
              )}
              {renderBucket(
                "Expiring in the next 30 days",
                "Upcoming renewals within the next month.",
                nonPilot.next30Days
              )}
              {renderBucket(
                "Expiring in the next 60 days",
                "Early visibility into renewals later this quarter.",
                nonPilot.next60Days
              )}
            </Section>

            <Section className="mb-8">
              <Heading className="text-xl text-primary mb-4">Trial plans</Heading>
              {renderBucket(
                "Ending in the next 7 days",
                "Trials ending soon that may need outreach.",
                pilot.next7Days
              )}
              {renderBucket(
                "Ending in the next 30 days",
                "Trials approaching conversion in the next month.",
                pilot.next30Days
              )}
              {renderBucket(
                "Ending in the next 60 days",
                "Trials that are early in their lifecycle.",
                pilot.next60Days
              )}
            </Section>

            <Section className="border-t border-gray-200 pt-4 mt-8 text-center">
              <Text className="text-xs text-muted-foreground mb-0">
                Generated automatically by Boost scheduled tasks on {formatDate(generatedAt)}.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

PlanExpirationDigestEmail.PreviewProps = {
  generatedAt: new Date().toISOString(),
  stage: "dev",
  reportDate: new Date().toISOString(),
  storageLocation: "s3://bucket/path/to/report.json",
  nonPilot: {
    next7Days: [
      {
        tenantId: "tenant-001",
        tenantName: "Acme Corp",
        plan: "pro",
        state: "active",
        billingEmail: "billing@acme.com",
        subscriptionId: "sub_123456",
        expiresOn: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        daysUntilExpiry: 3,
      },
    ],
    next30Days: [
      {
        tenantId: "tenant-002",
        tenantName: "TechStart Inc",
        plan: "enterprise",
        state: "active",
        billingEmail: "admin@techstart.com",
        subscriptionId: "sub_789012",
        expiresOn: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        daysUntilExpiry: 15,
      },
    ],
    next60Days: [
      {
        tenantId: "tenant-003",
        tenantName: "StartupXYZ",
        plan: "pro",
        state: "active",
        billingEmail: null,
        subscriptionId: null,
        expiresOn: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
        daysUntilExpiry: 45,
      },
    ],
  },
  pilot: {
    next7Days: [
      {
        tenantId: "tenant-004",
        tenantName: "New Startup",
        plan: "trial",
        state: "active",
        billingEmail: null,
        subscriptionId: null,
        expiresOn: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        daysUntilExpiry: 2,
      },
    ],
    next30Days: [
      {
        tenantId: "tenant-005",
        tenantName: "Early Stage Co",
        plan: "trial",
        state: "active",
        billingEmail: "founder@earlystage.com",
        subscriptionId: null,
        expiresOn: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        daysUntilExpiry: 20,
      },
    ],
    next60Days: [],
  },
} satisfies PlanExpirationDigestEmailProps;

export default PlanExpirationDigestEmail;
