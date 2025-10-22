"use client";
import { AlertTriangle, Clock, Navigation, Users } from "lucide-react";

const Problem = () => {
  const painPoints = [
    {
      icon: Navigation,
      title: "Resource Navigators Overwhelm",
      description:
        "Endless lists and ecosystem maps confuse founders instead of guiding them to the right programs.",
    },
    {
      icon: Clock,
      title: "Friction Creates Drop-offs",
      description:
        "Complex processes lead to disengaged founders and underutilized programs across your ecosystem.",
    },
    {
      icon: Users,
      title: "Teams Waste Time",
      description:
        "ESO teams spend valuable time on emails and meetings instead of creating meaningful impact.",
    },
  ];

  return (
    <section className="py-20 bg-muted/30">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-destructive/10 text-destructive px-4 py-2 rounded-full mb-6 border border-destructive/20">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-sm font-medium">The Challenge</span>
          </div>

          <h2 className="text-4xl md:text-5xl font-bold text-primary mb-6">
            Founders Get Lost in Your Ecosystem
          </h2>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Even the best entrepreneurial support organizations struggle with founder engagement.
            Complex resources and fragmented experiences create barriers instead of bridges to
            success.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {painPoints.map((point, index) => {
            const IconComponent = point.icon;
            return (
              <div key={index} className="text-center p-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 mb-6">
                  <IconComponent className="h-8 w-8 text-destructive" />
                </div>
                <h3 className="text-xl font-semibold text-primary mb-4">{point.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{point.description}</p>
              </div>
            );
          })}
        </div>

        {/* Visual representation */}
        <div className="mt-16 text-center">
          <div className="bg-card border rounded-xl p-8 max-w-2xl mx-auto">
            <div className="text-6xl mb-4">😕</div>
            <p className="text-lg text-muted-foreground italic">
              "There are so many programs and resources... I don't know where to start or what fits
              my startup."
            </p>
            <p className="text-sm text-muted-foreground mt-4">
              — Every founder navigating your ecosystem
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Problem;
