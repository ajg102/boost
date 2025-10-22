"use client";
import { cn } from "lib/utils";
import { BarChart3, Calendar, Zap } from "lucide-react";

const HowItWorks = () => {
  const steps = [
    {
      icon: Calendar,
      number: "01",
      title: "We onboard your programs in under 2 weeks",
      description:
        "Quick setup process gets your entire ecosystem mapped and ready for AI-powered matching.",
      color: "boost-blue",
    },
    {
      icon: Zap,
      number: "02",
      title: "Founders enter → get instant smart matches & journeys",
      description:
        "AI analyzes founder profiles and immediately connects them to perfect-fit programs and personalized pathways.",
      color: "boost-green",
    },
    {
      icon: BarChart3,
      number: "03",
      title: "You get live data + insights to improve funding and program design",
      description:
        "Access real-time analytics on founder engagement, program effectiveness, and ecosystem performance.",
      color: "boost-purple",
    },
  ];

  return (
    <section className="py-20 bg-background">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-6">How It Works</h2>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Getting started with Boost is simple. We handle the setup so you can focus on what
            matters most — supporting your founders and growing your ecosystem.
          </p>
        </div>

        <div className="space-y-16">
          {steps.map((step, index) => {
            const IconComponent = step.icon;
            const isEven = index % 2 === 1;

            return (
              <div
                key={index}
                className={`flex flex-col ${
                  isEven ? "lg:flex-row-reverse" : "lg:flex-row"
                } items-center gap-12`}
              >
                <div className="flex-1">
                  <div
                    className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-${step.color}/10 border-2 border-${step.color}/30 mb-6`}
                  >
                    <IconComponent
                      className={cn(`h-10 w-10`, {
                        "text-boost-blue": step.color === "boost-blue",
                        "text-boost-green": step.color === "boost-green",
                        "text-boost-purple": step.color === "boost-purple",
                      })}
                    />
                  </div>

                  <div
                    className={cn(`text-6xl font-bold text-${step.color}/20 mb-4`, {
                      "text-boost-blue": step.color === "boost-blue",
                      "text-boost-green": step.color === "boost-green",
                      "text-boost-purple": step.color === "boost-purple",
                    })}
                  >
                    {step.number}
                  </div>

                  <h3 className="text-2xl md:text-3xl font-bold text-primary mb-6 leading-tight">
                    {step.title}
                  </h3>

                  <p className="text-lg text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <div className="flex-1">
                  <div
                    className={cn(
                      ` border-2 border-dashed  rounded-xl p-8 h-64 flex items-center justify-center`,
                      {
                        "bg-boost-blue/5 border-boost-blue/20": step.color === "boost-blue",
                        "bg-boost-green/5 border-boost-green/20": step.color === "boost-green",
                        "bg-boost-purple/5 border-boost-purple/20": step.color === "boost-purple",
                      }
                    )}
                  >
                    <div className="text-center">
                      <div className="text-6xl mb-4">
                        {index === 0 ? "⚡" : index === 1 ? "🎯" : "📊"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Timeline connector for larger screens */}
        <div className="hidden lg:block absolute left-1/2 transform -translate-x-1/2 w-1 bg-border h-full top-0 opacity-20"></div>
      </div>
    </section>
  );
};

export default HowItWorks;
