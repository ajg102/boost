import { Button } from "components/ui/button";
import {
  ArrowUpRight,
  ChartLine,
  GaugeCircle,
  Layers,
  Network,
  Sparkles,
  Target,
  Users2,
} from "lucide-react";
import Link from "next/link";

const featureHighlights = [
  {
    icon: Sparkles,
    title: "AI-Guided Founder Journeys",
    description:
      "Translate your onboarding forms into an adaptive advisor that gives every founder a personalized roadmap in minutes.",
    bullets: [
      "Dynamic questions that flex with each founder's stage",
      "Instant recommendations mapped to your programs and partners",
      "Automated follow-ups that keep founders moving forward",
    ],
  },
  {
    icon: GaugeCircle,
    title: "Operational Efficiency",
    description:
      "Give your team back valuable time with workflows that surface the right founders, resources, and next steps.",
    bullets: [
      "Smart triage queues for coaches and program managers",
      "Centralized founder profiles with every interaction in one place",
      "Signals that highlight when a founder needs a nudge or support",
    ],
  },
  {
    icon: Network,
    title: "Ecosystem Connectivity",
    description:
      "Capture the full value of your entrepreneurial network with matchmaking that scales across partners and programs.",
    bullets: [
      "Partner-ready referrals with context founders actually use",
      "Resource library that stays fresh with AI-generated summaries",
      "Shared reporting that keeps funders and collaborators aligned",
    ],
  },
];

const outcomes = [
  {
    icon: Target,
    title: "Founder Outcomes",
    copy: "Ensure every founder gets a personalized path, knows what to work on next, and feels the momentum of visible progress.",
  },
  {
    icon: ChartLine,
    title: "Program Performance",
    copy: "See which interventions move the needle, understand utilization in real time, and highlight the impact funders crave.",
  },
  {
    icon: Layers,
    title: "Team Capacity",
    copy: "Make your staff, coaches, and navigators feel super-powered with context-rich dashboards and action-ready workflows.",
  },
  {
    icon: Users2,
    title: "Community Trust",
    copy: "Deliver an experience founders rave about—from first touch to graduation—while reinforcing your role as the ecosystem hub.",
  },
];

const proofPoints = [
  {
    stat: "24 hrs",
    detail: "to launch a white-labeled founder experience built from your website",
  },
  {
    stat: "3x",
    detail: "more founders supported per staff member with guided workflows",
  },
  {
    stat: "100%",
    detail: "visibility into founder journeys, milestones, and partner touchpoints",
  },
];

export const metadata = {
  title: "What You Get with Boost",
  description:
    "Explore the full suite of Boost features designed for entrepreneurial support organizations and founder ecosystems.",
};

export default function FeaturesPage() {
  return (
    <div className="flex-1 flex flex-col bg-background">
      <section className="relative overflow-hidden pt-32 pb-20">
        <div className="absolute inset-0 bg-linear-to-br from-boost-green/20 via-background to-boost-blue/20" />
        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1 text-sm font-medium text-primary">
            Built for Entrepreneurial Support Organizations
            <ArrowUpRight className="h-4 w-4" />
          </p>
          <h1 className="mt-6 text-4xl md:text-5xl lg:text-6xl font-bold text-primary">
            Everything you need to power founders across your ecosystem.
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
            Boost turns your intake, programming, and partner referrals into one seamless journey.
            It equips your team with AI co-pilots, actionable data, and modern founder experiences
            that deliver real traction.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" className="px-8 py-3" asChild>
              <a href="mailto:blake@getboost.tech?subject=Boost%20Quote%20Request">
                Contact Us to Request a Quote
              </a>
            </Button>
            <Button variant="outline" size="lg" className="px-8 py-3" asChild>
              <Link href="/tools/roi">Explore ROI Calculator</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid gap-10 md:grid-cols-3">
            {featureHighlights.map((feature) => (
              <div
                key={feature.title}
                className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-sm transition hover:-translate-y-2 hover:shadow-xl"
              >
                <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-primary/10 opacity-0 transition group-hover:opacity-100" />
                <div className="relative z-10">
                  <feature.icon className="mb-6 h-10 w-10 text-primary" />
                  <h3 className="text-2xl font-semibold text-primary">{feature.title}</h3>
                  <p className="mt-4 text-base text-muted-foreground">{feature.description}</p>
                  <ul className="mt-6 space-y-3 text-left">
                    {feature.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2 text-sm text-muted-foreground"
                      >
                        <span className="mt-1 h-2 w-2 rounded-full bg-primary" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-muted/40 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-primary">
                Designed to amplify the work of entrepreneurial support teams.
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                From intake to alumni engagement, Boost centralizes your founder data, streamlines
                communication, and brings the entire ecosystem into one view so you can focus on the
                relationships that matter.
              </p>
              <div className="mt-8 grid gap-6">
                {outcomes.map((outcome) => (
                  <div
                    key={outcome.title}
                    className="flex gap-4 rounded-2xl border border-border/60 bg-background p-6 shadow-sm"
                  >
                    <outcome.icon className="h-8 w-8 text-primary" />
                    <div>
                      <h3 className="text-xl font-semibold text-primary">{outcome.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{outcome.copy}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="absolute -inset-6 rounded-3xl bg-linear-to-br from-boost-green/30 to-boost-blue/30 blur-3xl" />
              <div className="relative rounded-3xl border border-border/40 bg-card/80 p-10 shadow-xl backdrop-blur">
                <h3 className="text-2xl font-semibold text-primary">
                  What your team sees in Boost
                </h3>
                <ul className="mt-6 space-y-4 text-sm text-muted-foreground">
                  <li>
                    <strong className="text-primary">Holistic founder profiles:</strong> every
                    intake answer, milestone, and program touch neatly organized.
                  </li>
                  <li>
                    <strong className="text-primary">Action boards:</strong> prioritized next steps
                    so every coach knows exactly who to support next.
                  </li>
                  <li>
                    <strong className="text-primary">Impact reporting:</strong> export-ready
                    dashboards that make funder updates effortless.
                  </li>
                  <li>
                    <strong className="text-primary">Automated nudges:</strong> timely SMS and email
                    prompts that keep founders moving without manual follow-up.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid gap-8 md:grid-cols-3">
            {proofPoints.map((proof) => (
              <div
                key={proof.stat}
                className="rounded-3xl border border-border/50 bg-card p-8 text-center shadow-sm"
              >
                <p className="text-4xl font-bold text-primary">{proof.stat}</p>
                <p className="mt-4 text-sm text-muted-foreground">{proof.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-24">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary">
            Ready to see Boost in action?
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Share a link to your current intake or program page and we will craft a proof of concept
            Boost experience tailored to your ecosystem.
          </p>
          <Button size="lg" className="mt-8 px-10 py-3" asChild>
            <a href="mailto:blake@getboost.tech?subject=Boost%20Quote%20Request">
              Contact Us to Request a Quote
            </a>
          </Button>
        </div>
      </section>
    </div>
  );
}
