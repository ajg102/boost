"use client";
import { Button } from "components/ui/button";
import { ArrowRight } from "lucide-react";

const NewHero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-background">
      {/* Subtle geometric patterns */}
      <div className="absolute inset-0 z-0 opacity-5">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-boost-green rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-boost-blue rounded-full blur-3xl"></div>
      </div>

      {/* Content */}
      <div className="relative mt-6 md:mt-10 z-10 max-w-6xl mx-auto px-6 text-center">
        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight text-primary">
          AI-Powered Matchmaking
          <span className="block">for Founders.</span>
          <span className="text-boost-green block">Smart Journeys for Ecosystems.</span>
        </h1>

        <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-4xl mx-auto leading-relaxed">
          Boost helps entrepreneurial support organizations engage more founders, reduce friction,
          and create better outcomes — all powered by AI.
        </p>

        <div className="flex flex-col items-center">
          <Button
            variant="default"
            size="lg"
            className="text-lg px-8 py-4 bg-primary text-primary-foreground hover:bg-primary/90 mb-6 cursor-pointer"
            onClick={() => window.open("mailto:blake@getboost.tech", "_blank")}
          >
            Request a Free Proof of Concept
            <ArrowRight className="h-5 w-5" />
          </Button>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            All you have to do is send us a link to your website and we will turn around in 48 hours
            a personalized version of Boost back to you to test!
          </p>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-muted-foreground">
        <div className="animate-bounce">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </div>
      </div>
    </section>
  );
};

export default NewHero;
