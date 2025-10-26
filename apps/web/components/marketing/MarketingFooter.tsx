import { Linkedin, Mail, TrendingUp } from "lucide-react";
import Link from "next/link";

/**
 * Renders the site's marketing footer containing branding and contact links.
 *
 * The footer is responsive and includes a "Boost" branding block with a short
 * tagline plus contact links for LinkedIn and email.
 *
 * @returns The footer JSX element
 */
function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-background mt-auto">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center md:items-start gap-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold text-primary">Boost</span>
            </div>
            <span className="text-sm text-muted-foreground">Made by a small team in MI</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="https://www.linkedin.com/company/boost-for-esos/?viewAsMember=true"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors"
              aria-label="Visit Boost on LinkedIn"
            >
              <Linkedin className="h-5 w-5" />
            </Link>

            <a
              className="text-muted-foreground hover:text-primary transition-colors"
              href="mailto:blake@getboost.tech"
              aria-label="Email Boost at blake@getboost.tech"
            >
              <Mail className="h-5 w-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default MarketingFooter;