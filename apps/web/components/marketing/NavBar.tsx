"use client";
import ProfileButton from "components/profile-button";
import { TrendingUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const Navbar = () => {
  const pathname = usePathname();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <TrendingUp className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold text-primary">Boost</span>
            </Link>

            <Link
              href="/features"
              className={`text-sm font-medium transition-colors relative ${
                pathname?.startsWith("/features")
                  ? "text-primary after:absolute after:bottom-[-8px] after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              What You Get
            </Link>

            <Link
              href="/tools/roi"
              className={`text-sm font-medium transition-colors relative ${
                pathname === "/tools/roi"
                  ? "text-primary after:absolute after:bottom-[-8px] after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              ROI Calculator
            </Link>

            <Link
              href="/blog"
              className={`text-sm font-medium transition-colors relative ${
                pathname?.startsWith("/blog")
                  ? "text-primary after:absolute after:bottom-[-8px] after:left-0 after:right-0 after:h-0.5 after:bg-primary"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              Blog
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {/* <Button
              variant="default"
              className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
              asChild
            >
              <a href="mailto:blake@getboost.tech" target="_blank" rel="noopener noreferrer">
                Email Us
              </a>
            </Button> */}
            <ProfileButton />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
