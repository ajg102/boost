import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  pixelBasedPreset,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";

interface MagicLinkSignInProps {
  signInUrl: string;
  expiresInMinutes: number;
}

export const MagicLinkSignIn = ({ signInUrl, expiresInMinutes }: MagicLinkSignInProps) => {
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
                foreground: "#2a2d32",
                "muted-foreground": "#6b7280",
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
            .hover\\:bg-primary\\/90:hover {
              background-color: rgba(25, 54, 87, 0.9);
            }
          `}</style>
        </Head>
        <Preview>Your secure sign-in link for Boost</Preview>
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
            {/* Header */}
            <Heading className="my-0 text-center leading-8 text-primary mb-8">
              Your Sign-In Link
            </Heading>

            <Section className="mb-8">
              <Text className="text-lg text-foreground text-center mb-0">
                Click the button below to securely sign in to your Boost account.
              </Text>
            </Section>

            {/* Sign-In Button */}
            <Section className="text-center mb-8">
              <Button
                href={signInUrl}
                className="bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-lg font-medium text-lg"
              >
                🔐 Sign In to Boost
              </Button>
            </Section>

            {/* Security Information */}
            <Section className="bg-boost-gold/20 rounded-lg p-6 mb-8">
              <Heading className="text-lg text-primary mb-4">Security Information</Heading>
              <ul className="text-base text-foreground space-y-2">
                <li>This link will expire in {expiresInMinutes} minutes</li>
                <li>The link can only be used once</li>
                <li>If you didn't request this sign-in link, you can safely ignore this email</li>
                <li>For your security, never share this link with anyone</li>
              </ul>
            </Section>

            {/* Alternative Access */}
            <Section className="bg-gray-50 rounded-lg p-6 mb-8">
              <Heading className="text-lg text-primary mb-4">Having trouble?</Heading>
              <Text className="text-base text-foreground mb-4">
                If the button above doesn't work, you can copy and paste this link into your
                browser:
              </Text>
              <Text className="text-sm text-muted-foreground break-all">{signInUrl}</Text>
            </Section>

            {/* Footer */}
            <Section className="text-center">
              <Text className="text-sm text-muted-foreground mb-0">
                This email was sent because you requested to sign in to your Boost account.
              </Text>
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

MagicLinkSignIn.PreviewProps = {
  signInUrl: "https://getboost.tech/sign-in/verify?token=abc123&email=user@example.com",
  expiresInMinutes: 15,
} satisfies MagicLinkSignInProps;

export default MagicLinkSignIn;
