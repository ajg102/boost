import NavBar from "components/marketing/NavBar";

/**
 * Layout for signed-in pages that includes the main navigation header.
 * 
 * This layout provides a consistent header across all authenticated user pages
 * including the account dashboard and other signed-in user experiences.
 * 
 * @param children - The page content to render below the header
 * @returns A layout with navigation header and page content
 */
export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <NavBar />
      <main className="pt-20 min-h-[calc(100vh-5rem)]">{children}</main>
    </div>
  );
}