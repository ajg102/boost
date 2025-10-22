"use client";
import clsx from "clsx";
import { ArrowRight, Route, TrendingUp, Users } from "lucide-react";

const SmartJourneys = () => {
  type JourneyColor = "boost-blue" | "boost-green" | "boost-purple" | "boost-gold";

  const colorClasses: Record<JourneyColor, { bg: string; border: string; text: string }> = {
    "boost-blue": {
      bg: "bg-boost-blue/10",
      border: "border-boost-blue/20",
      text: "text-boost-blue",
    },
    "boost-green": {
      bg: "bg-boost-green/10",
      border: "border-boost-green/20",
      text: "text-boost-green",
    },
    "boost-purple": {
      bg: "bg-boost-purple/10",
      border: "border-boost-purple/20",
      text: "text-boost-purple",
    },
    "boost-gold": {
      bg: "bg-boost-gold/10",
      border: "border-boost-gold/20",
      text: "text-boost-gold",
    },
  };
  const journeySteps = [
    { title: "Program Match", description: "AI finds perfect fit programs", color: "boost-blue" },
    {
      title: "Funding Guidance",
      description: "Connect to relevant opportunities",
      color: "boost-green",
    },
    { title: "Mentoring Match", description: "Find the right advisors", color: "boost-purple" },
    {
      title: "Space & Resources",
      description: "Access what you need, when you need it",
      color: "boost-gold",
    },
    {
      title: "Partnership Opportunities",
      description: "Ecosystem-wide collaboration",
      color: "boost-blue",
    },
  ];

  return (
    <section className="py-20 bg-muted/30">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-boost-purple/10 text-boost-purple px-4 py-2 rounded-full mb-6 border border-boost-purple/20">
            <Route className="h-4 w-4" />
            <span className="text-sm font-medium">The Breakthrough</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-6">
            Smart Founder Journeys
          </h2>

          <p className="text-xl text-muted-foreground max-w-4xl mx-auto leading-relaxed mb-8">
            Create personalized, step-by-step pathways through your ecosystem that keep founders
            engaged beyond first contact and automatically guide them to "what's next."
          </p>
        </div>

        {/* Journey visualization */}
        <div className="mb-16">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8">
            {journeySteps.map((step, index) => (
              <div
                key={step.title}
                className="flex flex-col items-center text-center group relative"
              >
                <div
                  className={clsx(
                    "w-16 h-16 rounded-full border-2 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300",
                    colorClasses[step.color as JourneyColor].bg,
                    colorClasses[step.color as JourneyColor].border
                  )}
                >
                  <span
                    className={clsx(
                      colorClasses[step.color as JourneyColor].text,
                      "font-bold text-lg"
                    )}
                  >
                    {index + 1}
                  </span>
                </div>
                <h4 className="font-semibold text-primary text-sm mb-1">{step.title}</h4>
                <p className="text-xs text-muted-foreground max-w-24">{step.description}</p>
                {index < journeySteps.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-muted-foreground mt-4 hidden md:block absolute transform translate-x-20" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Key benefits */}
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-card border rounded-xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <Users className="h-8 w-8 text-boost-green" />
              <h3 className="text-2xl font-semibold text-primary">Personalized Pathways</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Each founder receives a tailored experience based on their industry, stage, goals, and
              preferences through AI-driven personalization that evolves with their progress.
            </p>
          </div>

          <div className="bg-card border rounded-xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <TrendingUp className="h-8 w-8 text-boost-blue" />
              <h3 className="text-2xl font-semibold text-primary">Ecosystem Collaboration</h3>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Smart journeys support ecosystem-wide collaboration, automatically connecting founders
              to partners, mentors, and resources across your entire network for maximum impact.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SmartJourneys;
