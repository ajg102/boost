"use client";
import ProfileButton from "components/profile-button";
import { TrendingUp } from "lucide-react";
import Link from "next/link";

const Navbar = () => {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-primary">Boost</span>
          </Link>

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
