"use client";
import { Card, CardContent } from "components/ui/card";
import { BarChart3, TrendingUp, Users, Zap } from "lucide-react";

const ValueForESOs = () => {
  const benefits = [
    {
      icon: TrendingUp,
      title: "Boost Founder Engagement & Retention",
      description:
        "Keep founders actively engaged throughout their journey with personalized experiences that match their evolving needs.",
      color: "boost-green",
    },
    {
      icon: Zap,
      title: "Make Your Team More Productive",
      description:
        "Less admin work, more strategic impact. Automate matching and guidance so your team can focus on high-value activities.",
      color: "boost-blue",
    },
    {
      icon: BarChart3,
      title: "Gain Data & Insights",
      description:
        "Access powerful analytics for funding applications, impact reporting, and strategic decision-making across your ecosystem.",
      color: "boost-purple",
    },
    {
      icon: Users,
      title: "Scale Across Regions & Partnerships",
      description:
        "Expand your impact efficiently across multiple locations and partner organizations with consistent, AI-powered experiences.",
      color: "boost-gold",
    },
  ];

  return (
    <section className="py-20 bg-background">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-6">
            More Engaged Founders.
            <span className="block text-boost-green">More Productive Teams.</span>
            <span className="block text-boost-purple">Better Ecosystems.</span>
          </h2>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Boost transforms how entrepreneurial support organizations operate, delivering
            measurable improvements in founder outcomes and team efficiency.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {benefits.map((benefit, index) => {
            const IconComponent = benefit.icon;
            return (
              <Card
                key={index}
                className="group hover:shadow-xl transition-all duration-300 border-2 hover:border-boost-gold/30"
              >
                <CardContent className="p-8">
                  <div
                    className={`inline-flex items-center justify-center w-16 h-16 rounded-full bg-${benefit.color}/10 mb-6 group-hover:scale-110 transition-transform duration-300`}
                  >
                    <IconComponent className={`h-8 w-8 text-${benefit.color}`} />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-4">{benefit.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{benefit.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Impact callout */}
        <div className="mt-16 bg-boost-green/10 border border-boost-green/20 rounded-2xl p-8 text-center">
          <h3 className="text-2xl font-bold text-primary mb-4">
            Transform Your Organization's Impact
          </h3>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Join the leading ESOs using AI to create more effective founder experiences, reduce
            operational overhead, and demonstrate clear value to stakeholders and funders.
          </p>
        </div>
      </div>
    </section>
  );
};

export default ValueForESOs;
