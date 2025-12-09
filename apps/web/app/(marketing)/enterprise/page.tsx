import { Button } from "components/ui/button";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  FileText,
  Handshake,
  Lightbulb,
  Map,
  Network,
  Rocket,
  Target,
  Users,
} from "lucide-react";

export const metadata = {
  title: "Enterprise Solutions | Boost - Transform Your Rotational Programs",
  description:
    "Boost delivers tech-enabled services to transform enterprise rotational programs. Experience-driven approach with proven results from Capital One and other leading organizations.",
  keywords: [
    "enterprise rotational programs",
    "program management platform",
    "tech-enabled services",
    "enterprise solutions",
    "rotational program software",
    "program experience platform",
  ],
  openGraph: {
    title: "Enterprise Solutions | Boost",
    description:
      "Transform your enterprise rotational programs with Boost's tech-enabled service approach. Proven results, expert team, and a platform built for scale.",
    type: "website",
  },
};

const painPoints = [
  {
    title: "Painful Matching Processes",
    description:
      "Associates get matched to rotations through manual spreadsheets and endless back-and-forth emails. Your team wastes hours trying to align preferences, skills, and business needs while associates wait in uncertainty.",
  },
  {
    title: "Lack of Insight Transparency",
    description:
      "You can't see where associates are in their journey, which rotations they've completed, or how they're performing. Stakeholders ask for updates you can't provide, and associates feel lost without clear visibility into their progress.",
  },
  {
    title: "Rapidly Changing Business Requirements",
    description:
      "Business needs shift constantly, but your rotational program systems can't adapt. You're stuck with rigid processes that break when requirements change, forcing manual workarounds and frustrating both your team and associates.",
  },
  {
    title: "Disconnected Systems and Data Silos",
    description:
      "Associate data lives in HRIS systems, rotation assignments in spreadsheets, and feedback in email threads. Nothing connects, making it impossible to get a complete picture of program performance or associate outcomes.",
  },
];

const futureVision = [
  {
    icon: Network,
    title: "HRIS Integration & Unified Data",
    description:
      "Seamlessly integrate with your HRIS systems to automatically sync associate data, rotation history, and performance metrics. One source of truth that eliminates manual data entry and keeps everything in sync.",
  },
  {
    icon: Target,
    title: "Intelligent Matching & Placement",
    description:
      "Automated matching algorithms that consider associate preferences, skills, business needs, and rotation requirements. Associates get matched faster with better outcomes, and your team gets time back.",
  },
  {
    icon: BarChart3,
    title: "Complete Insight Transparency",
    description:
      "Real-time dashboards show exactly where every associate is in their rotational journey, which rotations they've completed, performance metrics, and program outcomes. Stakeholders get answers instantly, and associates see their progress clearly.",
  },
  {
    icon: Rocket,
    title: "Adaptive to Changing Requirements",
    description:
      "Platform that flexes when business needs shift. Update rotation requirements, adjust matching criteria, and modify program structures without breaking workflows or losing data. Your rotational program evolves with your organization.",
  },
];

const processSteps = [
  {
    step: "01",
    title: "Discovery & Scoping",
    description:
      "We start with free discovery conversations to understand your programs, pain points, and goals. We talk to non-decision makers first, then present findings to leadership.",
    icon: FileText,
  },
  {
    step: "02",
    title: "Iteration Sessions",
    description:
      "Collaborative workshops where we refine the solution, align on outcomes, and design the experience that will transform your programs.",
    icon: Handshake,
  },
  {
    step: "03",
    title: "Implementation Roadmap",
    description:
      "A detailed roadmap with timeline, milestones, and investment. We show you exactly how we'll deliver results and become your long-term partner.",
    icon: Map,
  },
  {
    step: "04",
    title: "Tech-Enabled Launch",
    description:
      "We implement the Boost platform alongside our service team, ensuring smooth rollout, team training, and immediate value delivery.",
    icon: Rocket,
  },
];

const teamMembers = [
  {
    name: "Blake Grewal",
    role: "Program Experience Visionary",
    firstSentence: "Sees programs experience differently.",
    restOfDescription:
      "He's creating the north star for programs and redefining program experiences. A serial program builder with experience building and running programs for multiple entrepreneurial ecosystems, supporting hundreds of participants and driving millions of dollars of growth.",
    imageUrl:
      "https://media.licdn.com/dms/image/v2/D5603AQF9awQ_R40CpA/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1710378015243?e=1766620800&v=beta&t=6D6NHD9DBDKp-n3f1lWUUmtBfIGaiPxrlqJYXaHd5uQ", // User will add image links
  },
  {
    name: "Alex Glick",
    role: "Enterprise Program Expert",
    firstSentence: "Been there, done that.",
    restOfDescription:
      "Experience at enterprises with some of the highest-rated development programs in the country. Built internal tools to support rotational program efforts and scaled them across the organization. Former hiring manager for rotational program associates.",
    imageUrl:
      "https://media.licdn.com/dms/image/v2/D4E03AQHwEPDtchDPgw/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1724630461176?e=1766620800&v=beta&t=pbGQaN9n60MuwQRT3tlbtSglgg9euLvlb8uUgj2uP8Y", // User will add image links
  },
  {
    name: "Ben Stover",
    role: "Results & Implementation Leader",
    firstSentence: "Making sure results happen.",
    restOfDescription:
      "Hands-on experience inside rotational programs. He knows how they should be built from the inside out. Expert in implementation and roll-out of large-scale enterprise projects, driving positive experiences and measurable outcomes for enterprise customers.",
    imageUrl:
      "https://media.licdn.com/dms/image/v2/D4E03AQHcM42FTC3nmw/profile-displayphoto-shrink_400_400/profile-displayphoto-shrink_400_400/0/1662658772017?e=1766620800&v=beta&t=MAsPb8qA0cgEnZMrkOEJf17fEeiq9VGbtX8q1_d7lLo", // User will add image links
  },
];

export default function EnterprisePage() {
  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden min-h-screen flex items-center">
        <div className="absolute inset-0 bg-linear-to-br from-boost-green/20 via-background to-boost-blue/20" />
        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center w-full py-20">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1 text-sm font-medium text-primary mb-6">
            <Building2 className="h-4 w-4" />
            Enterprise Solutions
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary">
            Transform Your Rotational Programs with Tech-Enabled Services
          </h1>
          <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
            Boost combines human expertise with powerful technology to deliver program experiences
            that scale, engage, and deliver measurable results.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" className="px-8 py-3" asChild>
              <a href="mailto:sales@getboost.tech?subject=Enterprise%20Program%20Inquiry">
                Request a Discovery Call
              </a>
            </Button>
            <Button variant="outline" size="lg" className="px-8 py-3" asChild>
              <a href="mailto:sales@getboost.tech?subject=Request%20Enterprise%20Deck">
                Request the Deck
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section className="py-20 bg-muted/40">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary">
              The Big Scary Problem Today
            </h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              If you're nodding your head, you're not alone. These challenges plague even the most
              well-funded rotational programs.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {painPoints.map((pain, index) => (
              <div
                key={index}
                className="rounded-2xl border border-border/60 bg-background p-8 shadow-sm hover:shadow-md transition-shadow"
              >
                <h3 className="text-xl font-semibold text-primary mb-3">{pain.title}</h3>
                <p className="text-muted-foreground">{pain.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Future Vision Section */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary">
              What the Future Should Look Like
            </h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              This is what you need. A rotational program experience that scales, engages
              associates, and delivers measurable impact.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {futureVision.map((vision, index) => (
              <div
                key={index}
                className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-6 shadow-sm transition hover:-translate-y-2 hover:shadow-xl"
              >
                <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-primary/10 opacity-0 transition group-hover:opacity-100" />
                <div className="relative z-10">
                  <vision.icon className="mb-4 h-10 w-10 text-primary" />
                  <h3 className="text-xl font-semibold text-primary mb-3">{vision.title}</h3>
                  <p className="text-sm text-muted-foreground">{vision.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who We Are Section */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary">Who We Are and Why Us</h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              Trust and belief that we are the ones to solve your problem. Built by a team of
              experts who've been in your shoes.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {teamMembers.map((member, index) => (
              <div
                key={index}
                className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-sm transition hover:shadow-xl"
              >
                <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-primary/10 opacity-0 transition group-hover:opacity-100" />
                <div className="relative z-10">
                  {member.imageUrl && (
                    <div className="mb-6 aspect-square w-full overflow-hidden rounded-2xl bg-muted">
                      <img
                        src={member.imageUrl}
                        alt={member.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary mb-3">
                    {member.role}
                  </div>
                  <h3 className="text-2xl font-semibold text-primary mb-3">{member.name}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    <span className="font-bold italic">{member.firstSentence}</span>{" "}
                    {member.restOfDescription}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How We Work Section */}
      <section className="py-20 bg-muted/40">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary">How We Work With You</h2>
            <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
              A humanized, tech-enabled service approach. Discovery is free, and we scope how we can
              be your long-term partner.
            </p>
          </div>

          {/* Tech-Enabled Service Explanation */}
          <div className="mb-16 rounded-3xl border border-border/60 bg-card p-10 shadow-xl">
            <div className="flex items-start gap-4 mb-6">
              <div className="rounded-full bg-primary/10 p-3">
                <Lightbulb className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-2xl font-semibold text-primary mb-4">
                  What is Tech-Enabled Service?
                </h3>
                <p className="text-muted-foreground mb-4">
                  We don't just hand you software and walk away. Boost combines:
                </p>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <strong className="text-primary">Human Expertise:</strong> Program builders
                      who understand your challenges and work alongside your team
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <strong className="text-primary">Powerful Platform:</strong> The Boost
                      platform that fuels our service delivery and scales with your needs
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <strong className="text-primary">Long-Term Partnership:</strong> We're not
                      just vendors. We're invested in your program's success
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Process Steps */}
          <div className="grid gap-6 md:grid-cols-2">
            {processSteps.map((step, index) => (
              <div
                key={index}
                className="group relative overflow-hidden rounded-3xl border border-border/60 bg-card p-8 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-primary/10 opacity-0 transition group-hover:opacity-100" />
                <div className="relative z-10">
                  <div className="flex items-start gap-4">
                    <div className="rounded-full bg-primary/10 p-4">
                      <step.icon className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="text-2xl font-bold text-primary/50">{step.step}</span>
                        <h3 className="text-xl font-semibold text-primary">{step.title}</h3>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Business Use Case Section */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="rounded-3xl border border-border/60 bg-linear-to-br from-primary/5 via-background to-primary/10 p-10 md:p-12 shadow-xl">
            <div className="text-center mb-8">
              <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
                The Business Case
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                This deck speaks to program managers (the user buyers) while including the business
                case that resonates with leadership and decision-makers.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-border/40 bg-background/80 p-6">
                <Users className="h-8 w-8 text-primary mb-3" />
                <h3 className="text-lg font-semibold text-primary mb-2">For Program Managers</h3>
                <p className="text-sm text-muted-foreground">
                  Understand how Boost will transform your day-to-day work and make you more
                  effective.
                </p>
              </div>
              <div className="rounded-xl border border-border/40 bg-background/80 p-6">
                <BarChart3 className="h-8 w-8 text-primary mb-3" />
                <h3 className="text-lg font-semibold text-primary mb-2">For Leadership</h3>
                <p className="text-sm text-muted-foreground">
                  See the ROI, impact metrics, and strategic value that justifies the investment.
                </p>
              </div>
              <div className="rounded-xl border border-border/40 bg-background/80 p-6">
                <Rocket className="h-8 w-8 text-primary mb-3" />
                <h3 className="text-lg font-semibold text-primary mb-2">For Your Organization</h3>
                <p className="text-sm text-muted-foreground">
                  Scale programs, improve outcomes, and deliver experiences that participants rave
                  about.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-muted/40">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
            Here's What to Do Next
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Ready to transform your rotational programs? Let's start with a discovery conversation.
            We'll understand your challenges, scope the opportunity, and show you how Boost can be
            your long-term partner.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" className="px-8 py-3" asChild>
              <a href="mailto:sales@getboost.tech?subject=Enterprise%20Program%20Inquiry">
                Request a Discovery Call
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <Button variant="outline" size="lg" className="px-8 py-3" asChild>
              <a href="mailto:sales@getboost.tech?subject=Request%20Enterprise%20Deck">
                Request the Deck
              </a>
            </Button>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Can you send me a copy of the deck? We'll customize it with your organization's name
            when possible to make it feel personal.
          </p>
        </div>
      </section>
    </div>
  );
}
