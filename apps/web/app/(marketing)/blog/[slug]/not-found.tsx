import { Button } from "components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/**
 * Render a full-page "Post Not Found" view for missing blog posts.
 *
 * @returns A JSX element containing a centered title, explanatory message, and a button-styled link that navigates back to `/blog`.
 */
export default function NotFound() {
  return (
    <div className="min-h-screen pt-20 pb-16 flex items-center justify-center">
      <div className="max-w-2xl mx-auto px-6 text-center">
        <h1 className="text-4xl font-bold mb-4">Post Not Found</h1>
        <p className="text-muted-foreground mb-8">
          The blog post you're looking for doesn't exist or has been removed.
        </p>
        <Button asChild>
          <Link href="/blog">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Blog
          </Link>
        </Button>
      </div>
    </div>
  );
}