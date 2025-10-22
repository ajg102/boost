"use client";
import { Card, CardContent } from "components/ui/card";
import { Sparkles, Target, Zap } from "lucide-react";

const Solution = () => {
  const features = [
    {
      icon: Target,
      title: "Smart Program Matching",
      description:
        "Instantly connects founders to their best-fit program based on their unique profile and needs.",
    },
    {
      icon: Sparkles,
      title: "No More Endless Lists",
      description:
        "Just 'what's right for me, right now' — personalized recommendations that cut through the noise.",
    },
    {
      icon: Zap,
      title: "Frictionless Experience",
      description:
        "Dynamic, personalized experience that adapts to each founder's journey and goals.",
    },
  ];

  return (
    <section className="py-20 bg-background">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-boost-green/10 text-boost-green px-4 py-2 rounded-full mb-6 border border-boost-green/20">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-medium">The Solution</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-6">
            AI-Powered Matchmaking
          </h2>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Transform how founders discover and engage with your ecosystem. Our AI understands each
            founder's unique situation and instantly connects them to their perfect next step.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {features.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Card
                key={index}
                className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-boost-green/30"
              >
                <CardContent className="p-8 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-boost-green/10 mb-6 group-hover:scale-110 transition-transform duration-300">
                    <IconComponent className="h-8 w-8 text-boost-green" />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-4">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Mock-up placeholder */}
        <div className="bg-muted/50 border-2 border-dashed border-border rounded-xl p-12 text-center">
          <div className="max-w-2xl mx-auto">
            <div className="text-6xl mb-4">🎯</div>
            <h3 className="text-2xl font-semibold text-primary mb-4">Boost Interface Preview</h3>
            <p className="text-lg text-muted-foreground mb-6">
              See how founders get instant, personalized program matches based on their startup
              profile, stage, industry, and goals — no more searching through endless directories.
            </p>
            <div className="bg-boost-green/10 border border-boost-green/20 rounded-lg p-4">
              <p className="text-boost-green font-medium">
                "Perfect match: 3 programs tailored for your B2B SaaS startup at seed stage"
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Solution;
