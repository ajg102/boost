"use client";
import MarketingFooter from "./MarketingFooter";
import Navbar from "./NavBar";
import UpdatedHero from "./UpdatedHero";

function MarketingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <UpdatedHero />
      <MarketingFooter />
    </div>
  );
}

export default MarketingPage;
