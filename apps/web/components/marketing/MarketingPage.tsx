"use client";
import MarketingFooter from "./MarketingFooter";
import Navbar from "./NavBar";
import UpdatedHero from "./UpdatedHero";

/**
 * Layout component that renders the marketing page structure.
 *
 * Renders the site navigation, the updated hero section, and the marketing footer in a full-height vertical layout.
 *
 * @returns The page JSX element containing Navbar, UpdatedHero, and MarketingFooter arranged in a column that fills the viewport height.
 */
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