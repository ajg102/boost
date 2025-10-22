"use client";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader } from "components/ui/card";
import { Check, Zap } from "lucide-react";

const SimplePricing = () => {
  const pricingFeatures = [
    "Complete AI-powered matchmaking system",
    "Smart founder journey creation",
    "Advanced analytics & insights dashboard",
    "Priority setup & onboarding (under 2 weeks)",
    "Ongoing support & optimization",
    "Custom branding for your organization",
    "Regional scaling options available",
  ];

  return (
    <section id="pricing" className="py-20 bg-muted/30">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-boost-gold/10 text-boost-gold px-4 py-2 rounded-full mb-6 border border-boost-gold/20">
            <Zap className="h-4 w-4" />
            <span className="text-sm font-medium">Simple Pricing</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-6">
            Transform Your Ecosystem Today
          </h2>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            One flat fee. Fast onboarding. Immediate impact. Optional regional pricing for
            multi-location organizations.
          </p>
        </div>

        <Card className="relative overflow-hidden border-2 border-boost-green/30 shadow-2xl">
          <div className="absolute top-0 left-0 right-0">
            <div className="bg-boost-green text-white text-center py-3 text-sm font-medium">
              🚀 Get Started in Under 2 Weeks
            </div>
          </div>

          <CardHeader className="text-center pt-16 pb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-boost-green/10 mx-auto mb-6">
              <Zap className="h-10 w-10 text-boost-green" />
            </div>

            <h3 className="text-3xl font-bold text-primary mb-4">Boost Complete</h3>
            <div className="text-5xl font-bold text-boost-green mb-4">Custom Pricing</div>
            <p className="text-muted-foreground text-lg leading-relaxed">
              Tailored to your organization size, scope, and regional needs. Flat fee structure with
              no hidden costs.
            </p>
          </CardHeader>

          <CardContent className="px-8 pb-8">
            <ul className="space-y-4 mb-8">
              {pricingFeatures.map((feature, index) => (
                <li key={index} className="flex items-start gap-3">
                  <Check className="h-6 w-6 text-boost-green flex-shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              variant="default"
              className="w-full bg-boost-green text-white hover:bg-boost-green/90 text-lg py-4 cursor-pointer"
              size="lg"
              onClick={() => window.open("mailto:blake@getboost.tech", "_blank")}
            >
              Request a Free Proof of Concept
            </Button>

            <div className="text-center mt-6 text-sm text-muted-foreground">
              <p>💡 See Boost in action with your actual programs and founder profiles</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default SimplePricing;
