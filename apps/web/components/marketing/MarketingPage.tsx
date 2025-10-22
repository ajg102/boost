"use client";
import HowItWorks from "./HowItWorks";
import Navbar from "./NavBar";
import NewHero from "./NewHero";
import Problem from "./Problem";
import SimplePricing from "./SimplePricing";
import SmartJourneys from "./SmartJourneys";
import Solution from "./Solution";
import ValueForESOs from "./ValueForESOs";

function MarketingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <NewHero />
      <Problem />
      <Solution />
      <SmartJourneys />
      <ValueForESOs />
      <HowItWorks />
      <SimplePricing />
    </div>
  );
}

export default MarketingPage;
