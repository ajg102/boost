import MarketingPage from "components/marketing/MarketingPage";

/**
 * Client-side marketing landing page that composes and renders the top-level marketing sections.
 *
 * Renders a full-height container with the following components in order: Navbar, NewHero, Problem,
 * Solution, SmartJourneys, ValueForESOs, HowItWorks, and SimplePricing. This component accepts no
 * props and serves as the default page entry for the marketing route.
 *
 * @returns The page's JSX element tree.
 */
export default function Page() {
  return <MarketingPage />;
}
