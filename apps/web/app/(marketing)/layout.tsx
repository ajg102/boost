import MarketingFooter from "components/marketing/MarketingFooter";
import Navbar from "components/marketing/NavBar";

/**
 * Global layout component for all marketing pages.
 *
 * Provides consistent header (Navbar) and footer (MarketingFooter) across
 * all marketing routes including the main page and tools like ROI calculator.
 *
 * @param children - The page content to render between header and footer
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex">{children}</main>
      <MarketingFooter />
    </div>
  );
}
