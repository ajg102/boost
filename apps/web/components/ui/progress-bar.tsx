import { cn } from "lib/utils";

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
  className?: string;
}

/**
 * Renders a horizontal step progress bar with a numeric step label and percentage.
 *
 * The component clamps `currentStep` to the range [0, max(1, totalSteps)] and computes
 * a rounded percent fill for the bar. If `totalSteps` is less than 1 it is treated as 1
 * to avoid division by zero.
 *
 * @param currentStep - Current step index (will be clamped to [0, totalSteps])
 * @param totalSteps - Total number of steps (values < 1 are treated as 1)
 * @param className - Optional additional CSS class names applied to the outer container
 * @returns A JSX element containing the step label, percentage text, and an animated progress fill
 */
export function ProgressBar({ currentStep, totalSteps, className }: ProgressBarProps) {
  const safeTotal = Math.max(1, totalSteps);
  const clampedStep = Math.min(Math.max(currentStep, 0), safeTotal);
  const ratio = clampedStep / safeTotal;
  const percent = Math.round(ratio * 100);
  return (
    <div className={cn("w-full", className)}>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-muted-foreground">
          Step {currentStep} of {totalSteps}
        </span>
        <span className="text-sm font-medium text-primary">{Math.round(percent)}% Complete</span>
      </div>
      <div className="w-full bg-muted rounded-full h-2">
        <div
          className="bg-primary h-2 rounded-full transition-all duration-300 ease-in-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
