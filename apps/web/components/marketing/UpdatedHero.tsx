import { Button } from "components/ui/button";
import { ArrowRight } from "lucide-react";
import SampleResult from "./SampleResult";
const UpdatedHero = () => {
  return (
    <section className="relative flex flex-col flex-1 items-center justify-center overflow-hidden bg-background pt-24">
      {/* Subtle geometric patterns */}
      <div className="absolute inset-0 z-5 opacity-50 bg-background w-full h-full hidden lg:block">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-boost-green rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-boost-blue rounded-full blur-3xl"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 w-full flex flex-col flex-1 align-top">
        <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold leading-tight text-primary">
          It's like an intake form, but better.
        </h1>
        <div className="grid md:grid-cols-2 gap-8 my-auto ">
          {/* Left side - Copy and CTA */}
          <div className="text-left">
            <div className="text-base md:text-lg text-muted-foreground mb-6 space-y-4">
              <p>
                The smart intake experience powered by Boost gives founders a personalized roadmap
                of what they should focus on now and the programs in your ecosystem that can help
                them get there.
              </p>
              <p>Empowering your team to provide more impactful support and do more, with less.</p>
            </div>

            <div className="flex flex-col items-start gap-3">
              <Button
                variant="default"
                size="lg"
                className="text-base px-8 py-3 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                asChild
              >
                <a
                  href="mailto:blake@getboost.tech"
                  aria-label="Email Boost at blake@getboost.tech"
                >
                  Request a Free Proof of Concept
                  <ArrowRight className="h-5 w-5" />
                </a>
              </Button>

              <p className="text-sm md:text-base text-muted-foreground max-w-lg">
                All you have to do is send us a link to your website and we will turn around in 24
                hours a white-labeled version of Boost for your organization.
              </p>
            </div>
          </div>

          {/* Right side - Video Embed */}
          <div className="w-full flex items-center justify-center">
            <div className="w-full rounded-lg overflow-hidden shadow-xl bg-muted flex items-center justify-center">
              <SampleResult />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default UpdatedHero;
