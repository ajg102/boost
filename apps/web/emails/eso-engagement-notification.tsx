import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Link,
  pixelBasedPreset,
  Preview,
  Row,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

interface ESOEngagementNotificationProps {
  submitterName: string;
  submitterEmail: string;
  submissionDate: string;
  matchedPrograms: {
    name: string;
    description?: string;
  }[];
  actionItems: {
    title: string;
    description: string;
  }[];
  milestones: {
    title: string;
    description: string;
    completed: boolean;
  }[];
}

export const ESOEngagementNotification = ({
  submitterName,
  submitterEmail,
  submissionDate,
  matchedPrograms,
  actionItems,
  milestones,
}: ESOEngagementNotificationProps) => {
  return (
    <Html>
      <Tailwind
        config={{
          presets: [pixelBasedPreset],
          theme: {
            extend: {
              colors: {
                primary: "#193657",
                "primary-foreground": "#fbfbf9",
                secondary: "#4b586c",
                "secondary-foreground": "#fbfbf9",
                accent: "#e3d8c4",
                "accent-foreground": "#2a2d32",
                background: "#f6f4ee",
                "background-foreground": "#2a2d32",
                "boost-gold": "hsl(38 35% 83%)",
                "boost-green": "hsl(38 35% 75%)",
                "boost-purple": "hsl(217 18% 36%)",
                "boost-blue": "hsl(212 55% 22%)",
                success: "#10b981",
                "success-light": "#d1fae5",
              },
              fontFamily: {
                sans: ["Poppins", "ui-sans-serif", "sans-serif", "system-ui"],
                heading: ["Poppins", "ui-sans-serif", "sans-serif", "system-ui"],
                body: ["Poppins", "ui-sans-serif", "sans-serif", "system-ui"],
              },
              spacing: {
                0: "0px",
                20: "20px",
                45: "45px",
              },
            },
          },
        }}
      >
        <Head>
          <style>{`
            .last\\:mb-0:last-child {
              margin-bottom: 0;
            }
            .hover\\:bg-success\\/90:hover {
              background-color: rgba(16, 185, 129, 0.9);
            }
            .space-y-3 > * + * {
              margin-top: 0.75rem;
            }
          `}</style>
        </Head>
        <Preview>New ESO Engagement Request - {submitterName} wants to connect</Preview>
        <Body className="bg-background font-sans text-base">
          {/* Boost Logo Section */}
          <Container className="bg-white p-8 text-center">
            <div style={{ margin: "0 auto", textAlign: "center", marginBottom: "12px" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor: "#193657",
                  borderRadius: "8px",
                  display: "inline-block",
                  verticalAlign: "middle",
                  marginRight: "8px",
                }}
              >
                <span
                  style={{
                    color: "#fbfbf9",
                    fontWeight: "700",
                    fontSize: "18px",
                    lineHeight: "32px",
                    display: "block",
                    textAlign: "center",
                  }}
                >
                  ↗
                </span>
              </div>
              <span
                style={{
                  fontSize: "24px",
                  lineHeight: "32px",
                  fontWeight: "700",
                  color: "#193657",
                  verticalAlign: "middle",
                }}
              >
                Boost
              </span>
            </div>
            <Text className="text-sm text-muted-foreground mb-0">
              By Entrepreneurs, for Entrepreneurs
            </Text>
          </Container>

          <Container className="bg-white p-8">
            {/* Header with Success Badge */}
            <div style={{ margin: "0 auto", textAlign: "center", marginBottom: "32px" }}>
              <div
                style={{
                  backgroundColor: "#d1fae5",
                  borderRadius: "50%",
                  padding: "12px",
                  display: "inline-block",
                }}
              >
                <div
                  style={{
                    width: "24px",
                    height: "24px",
                    backgroundColor: "#10b981",
                    borderRadius: "50%",
                    display: "inline-block",
                    textAlign: "center",
                    lineHeight: "24px",
                  }}
                >
                  <span
                    style={{
                      color: "white",
                      fontSize: "14px",
                      fontWeight: "700",
                    }}
                  >
                    ✓
                  </span>
                </div>
              </div>
            </div>

            <Heading className="my-0 text-center leading-8 text-primary mb-8">
              New ESO Engagement Request
            </Heading>

            <Section className="mb-8">
              <Text className="text-lg text-foreground text-center mb-0">
                Great news! A founder has completed their journey and is ready to engage with your
                programs.
              </Text>
            </Section>

            {/* Submitter Information Card */}
            <Section className="bg-gray-50 rounded-lg p-6 mb-8">
              <Heading className="text-lg text-primary mb-4">Founder Details</Heading>
              <Row>
                <Column>
                  <Text className="text-base text-foreground mb-2">
                    <strong>Name:</strong> {submitterName}
                  </Text>
                  <Text className="text-base text-foreground mb-2">
                    <strong>Email:</strong>{" "}
                    <Link
                      href={`mailto:${submitterEmail}`}
                      aria-label={`Email ${submitterEmail}`}
                      className="text-primary underline"
                    >
                      {submitterEmail}
                    </Link>
                  </Text>

                  <Text className="text-base text-foreground mb-0">
                    <strong>Submitted:</strong> {submissionDate}
                  </Text>
                </Column>
              </Row>
            </Section>

            {/* Matched Programs */}
            <Section className="bg-boost-gold/20 rounded-lg p-6 mb-8">
              <Heading className="text-lg text-primary mb-4">Matched Programs</Heading>
              {matchedPrograms.map((program, index) => (
                <div key={index} className="mb-3 last:mb-0">
                  <Text className="text-base text-foreground mb-1">
                    <strong>{program.name}</strong>
                  </Text>
                  {program.description && (
                    <Text className="text-sm text-muted-foreground mb-0">
                      {program.description}
                    </Text>
                  )}
                </div>
              ))}
            </Section>

            {/* PDF Section */}
            <Section className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-6 mb-8">
              <Heading className="text-lg text-primary mb-4">Journey Report</Heading>
              <Text className="text-base text-foreground mb-0">
                The founder's completed journey report is attached to this email for your review.
              </Text>
            </Section>

            {/* Action Buttons */}
            <Section className="text-center mb-8">
              <Button
                href={`mailto:${submitterEmail}?subject=Re: Your ESO Engagement Request&body=Hi ${submitterName},%0D%0A%0D%0AThank you for your interest in our programs. I'd love to connect with you to discuss how we can support your entrepreneurial journey.%0D%0A%0D%0ABest regards,`}
                className="bg-success hover:bg-success/90 text-white px-6 py-3 rounded-lg font-medium"
              >
                📧 Reply to Founder
              </Button>
            </Section>

            {/* Action Items */}
            <Section className="bg-blue-50 rounded-lg p-6 mb-6">
              <Heading className="text-lg text-primary mb-4">Action Items</Heading>
              <ul className="text-base text-foreground space-y-3">
                {actionItems.map((item, index) => (
                  <li key={index} className="flex items-start">
                    <span className="text-primary mr-2 font-bold">{index + 1}.</span>
                    <div>
                      <span className="font-medium">{item.title}</span>
                      <Text className="text-sm text-muted-foreground mt-1 mb-0">
                        {item.description}
                      </Text>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>

            {/* Milestones */}
            <Section className="bg-green-50 rounded-lg p-6">
              <Heading className="text-lg text-primary mb-4">Milestones & Checkpoints</Heading>
              <ul className="text-base text-foreground space-y-3">
                {milestones.map((milestone, index) => (
                  <li key={index} className="flex items-start">
                    <span
                      className={`mr-2 font-bold ${
                        milestone.completed ? "text-success" : "text-gray-400"
                      }`}
                    >
                      {milestone.completed ? "✓" : "○"}
                    </span>
                    <div>
                      <span
                        className={`font-medium ${
                          milestone.completed ? "text-success" : "text-foreground"
                        }`}
                      >
                        {milestone.title}
                      </span>
                      <Text className="text-sm text-muted-foreground mt-1 mb-0">
                        {milestone.description}
                      </Text>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          </Container>

          {/* Footer */}
          <Container className="mt-20">
            <Text className="mb-45 text-center text-muted-foreground text-sm">
              Boost - AI-Powered Matchmaking for Founders
            </Text>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

ESOEngagementNotification.PreviewProps = {
  submitterName: "Sarah Johnson",
  submitterEmail: "sarah.johnson@example.com",
  submissionDate: "January 15, 2024 at 2:30 PM",
  matchedPrograms: [
    {
      name: "TechStars Accelerator Program",
      description: "12-week intensive accelerator for early-stage startups",
    },
    {
      name: "Mentorship Network",
      description: "Connect with experienced entrepreneurs and industry experts",
    },
  ],
  actionItems: [
    {
      title: "Review Journey Report",
      description: "Analyze the founder's responses to understand their needs and goals",
    },
    {
      title: "Initial Outreach",
      description: "Reach out within 24-48 hours to maintain engagement momentum",
    },
    {
      title: "Schedule Consultation",
      description: "Set up an initial meeting to discuss program fit and next steps",
    },
  ],
  milestones: [
    {
      title: "Application Review",
      description: "Initial assessment of founder's application and journey responses",
      completed: true,
    },
    {
      title: "Initial Interview",
      description: "First conversation to understand founder's goals and program fit",
      completed: false,
    },
    {
      title: "Program Acceptance",
      description: "Final decision on program admission and next steps",
      completed: false,
    },
  ],
} satisfies ESOEngagementNotificationProps;

export default ESOEngagementNotification;
