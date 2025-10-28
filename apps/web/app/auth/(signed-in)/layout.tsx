import NavBar from "components/marketing/NavBar";

/**
 * Provide a consistent signed-in page layout that renders the main navigation header above page content.
 *
 * @param children - Page content rendered below the navigation header
 * @returns A React element that displays the navigation header above the provided `children`
 */
export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main className="pt-20 min-h-[calc(100vh-5rem)]">{children}</main>
    </div>
  );
}