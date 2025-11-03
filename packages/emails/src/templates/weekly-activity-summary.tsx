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

export interface WeeklyActivityEventStat {
  name: string;
  count: number;
}

export interface WeeklyActivityTenantSummary {
  tenantId: string;
  tenantName: string;
  plan: string;
  state: string;
  journeysStarted: { last7: number; last30: number };
  journeysCompleted: { last7: number; last30: number };
  events: {
    last7: WeeklyActivityEventStat[];
    last30: WeeklyActivityEventStat[];
  };
}

export interface WeeklyActivitySummaryEmailProps {
  generatedAt: string;
  stage: string;
  weekStart: string;
  monthStart: string;
  storageLocation: string;
  global: {
    journeysStarted: { last7: number; last30: number };
    journeysCompleted: { last7: number; last30: number };
    events: {
      last7: WeeklyActivityEventStat[];
      last30: WeeklyActivityEventStat[];
    };
  };
  tenants: WeeklyActivityTenantSummary[];
}

function formatDate(input: string) {
  const date = new Date(input);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function renderEventList(title: string, events: WeeklyActivityEventStat[]) {
  if (!events.length) {
    return <Text className="text-sm text-muted-foreground mb-0">No tracked events.</Text>;
  }

  return (
    <ul className="text-sm text-foreground mb-0">
      {events.map((event) => (
        <li key={event.name} className="mb-1">
          <span className="font-medium">{event.name}</span>
          <span className="text-muted-foreground"> — {event.count}</span>
        </li>
      ))}
    </ul>
  );
}

export const WeeklyActivitySummaryEmail = ({
  generatedAt,
  stage,
  weekStart,
  monthStart,
  storageLocation,
  global,
  tenants,
}: WeeklyActivitySummaryEmailProps) => (
  <Html>
    <Tailwind config={{ presets: [pixelBasedPreset] }}>
      <Head />
      <Preview>
        {`Weekly activity digest – ${tenants.length} tenant${tenants.length === 1 ? "" : "s"}`}
      </Preview>
      <Body className="bg-[#f6f4ee] font-sans">
        <Container className="bg-white my-8 max-w-3xl rounded-xl p-8 shadow-sm">
          <Heading className="text-2xl font-semibold text-primary mb-2">
            Weekly activity digest
          </Heading>
          <Text className="text-sm text-muted-foreground mb-6">
            Generated {formatDate(generatedAt)} • Stage: {stage}
          </Text>

          <Section className="bg-[#f1f7ff] rounded-lg p-5 mb-6">
            <Row>
              <Column>
                <Heading className="text-base text-primary mb-2">Reporting windows</Heading>
                <Text className="text-sm text-foreground mb-1">
                  Week starting {formatDate(weekStart)}
                </Text>
                <Text className="text-sm text-foreground mb-0">
                  Month starting {formatDate(monthStart)}
                </Text>
              </Column>
              <Column align="right">
                <Text className="text-xs text-muted-foreground mb-0">Report archived at:</Text>
                <Text className="text-xs text-primary break-all mb-0">{storageLocation}</Text>
              </Column>
            </Row>
          </Section>

          <Section className="mb-8">
            <Heading className="text-xl text-primary mb-4">Global activity</Heading>
            <Row className="mb-4">
              <Column>
                <Text className="text-sm text-foreground mb-1">
                  Journeys started: {global.journeysStarted.last7} (7d) •{" "}
                  {global.journeysStarted.last30} (30d)
                </Text>
                <Text className="text-sm text-foreground mb-0">
                  Journeys completed: {global.journeysCompleted.last7} (7d) •{" "}
                  {global.journeysCompleted.last30} (30d)
                </Text>
              </Column>
            </Row>
            <Row>
              <Column>
                <Heading className="text-base text-primary mb-2">Top events (7 days)</Heading>
                {renderEventList("Events", global.events.last7)}
              </Column>
              <Column>
                <Heading className="text-base text-primary mb-2">Top events (30 days)</Heading>
                {renderEventList("Events", global.events.last30)}
              </Column>
            </Row>
          </Section>

          <Section>
            <Heading className="text-xl text-primary mb-4">Tenant snapshots</Heading>
            {tenants.map((tenant) => (
              <Section key={tenant.tenantId} className="border border-gray-200 rounded-lg p-5 mb-4">
                <Heading className="text-lg text-primary mb-2">{tenant.tenantName}</Heading>
                <Text className="text-xs uppercase tracking-wide text-muted-foreground mb-4">
                  Plan: {tenant.plan} • State: {tenant.state} • ID: {tenant.tenantId}
                </Text>
                <Row className="mb-4">
                  <Column>
                    <Text className="text-sm text-foreground mb-1">
                      Journeys started: {tenant.journeysStarted.last7} (7d)
                    </Text>
                    <Text className="text-sm text-foreground mb-0">
                      Journeys started: {tenant.journeysStarted.last30} (30d)
                    </Text>
                  </Column>
                  <Column>
                    <Text className="text-sm text-foreground mb-1">
                      Journeys completed: {tenant.journeysCompleted.last7} (7d)
                    </Text>
                    <Text className="text-sm text-foreground mb-0">
                      Journeys completed: {tenant.journeysCompleted.last30} (30d)
                    </Text>
                  </Column>
                </Row>
                <Row>
                  <Column>
                    <Heading className="text-sm text-primary mb-2">Key events (7 days)</Heading>
                    {renderEventList("Events", tenant.events.last7)}
                  </Column>
                  <Column>
                    <Heading className="text-sm text-primary mb-2">Key events (30 days)</Heading>
                    {renderEventList("Events", tenant.events.last30)}
                  </Column>
                </Row>
              </Section>
            ))}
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

WeeklyActivitySummaryEmail.PreviewProps = {
  generatedAt: new Date().toISOString(),
  stage: "dev",
  weekStart: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  monthStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
  storageLocation: "s3://bucket/path/to/report.json",
  global: {
    journeysStarted: { last7: 150, last30: 650 },
    journeysCompleted: { last7: 120, last30: 520 },
    events: {
      last7: [
        { name: "journey.started", count: 150 },
        { name: "journey.completed", count: 120 },
        { name: "program.viewed", count: 85 },
      ],
      last30: [
        { name: "journey.started", count: 650 },
        { name: "journey.completed", count: 520 },
        { name: "program.viewed", count: 420 },
      ],
    },
  },
  tenants: [
    {
      tenantId: "tenant-001",
      tenantName: "Acme Corp",
      plan: "pro",
      state: "active",
      journeysStarted: { last7: 45, last30: 180 },
      journeysCompleted: { last7: 38, last30: 155 },
      events: {
        last7: [
          { name: "journey.started", count: 45 },
          { name: "journey.completed", count: 38 },
        ],
        last30: [
          { name: "journey.started", count: 180 },
          { name: "journey.completed", count: 155 },
        ],
      },
    },
    {
      tenantId: "tenant-002",
      tenantName: "TechStart Inc",
      plan: "trial",
      state: "active",
      journeysStarted: { last7: 12, last30: 48 },
      journeysCompleted: { last7: 8, last30: 32 },
      events: {
        last7: [{ name: "journey.started", count: 12 }],
        last30: [{ name: "journey.started", count: 48 }],
      },
    },
  ],
} satisfies WeeklyActivitySummaryEmailProps;

export default WeeklyActivitySummaryEmail;
