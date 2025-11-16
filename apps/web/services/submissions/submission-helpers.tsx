import {
  CheckCircle2,
  Lightbulb,
  Target,
  TrendingUp,
} from "lucide-react";

/**
 * Returns an icon component based on recommendation/todo rank.
 *
 * @param rank - The priority rank (1-3+)
 * @returns A React icon component
 */
export function getRecommendationIcon(rank: number) {
  switch (rank) {
    case 1:
      return <Target className="h-5 w-5 text-primary" />;
    case 2:
      return <TrendingUp className="h-5 w-5 text-secondary" />;
    case 3:
      return <Lightbulb className="h-5 w-5 text-accent" />;
    default:
      return <CheckCircle2 className="h-5 w-5 text-muted-foreground" />;
  }
}

/**
 * Returns Tailwind CSS classes for priority badge colors based on rank.
 *
 * @param rank - The priority rank (1-3+)
 * @returns Tailwind CSS class string for badge colors
 */
export function getPriorityColor(rank: number): string {
  switch (rank) {
    case 1:
      return "bg-primary text-primary-foreground";
    case 2:
      return "bg-secondary text-secondary-foreground";
    case 3:
      return "bg-accent text-accent-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

