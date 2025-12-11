"use client";

import { updateTenantFeatureFlag } from "app/actions/tenant/updateTenantFeatureFlag";
import { Label } from "components/ui/label";
import { Switch } from "components/ui/switch";
import { LockIcon } from "lucide-react";
import { ErrorCode } from "models/error/types";
import { isErr } from "models/error/utils";
import { TenantFeatureFlagsSettings } from "models/tenant/settings";
import { useParams } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useDashboardSettings } from "./dashboard-settings-context";

interface FeatureFlagToggleProps {
  title: string;
  featureFlagKey: keyof TenantFeatureFlagsSettings;
  value: boolean;
  description: string;
  disabled?: boolean;
}

function FeatureFlagToggle({
  title,
  featureFlagKey,
  value,
  description,
  disabled = false,
}: FeatureFlagToggleProps) {
  const params = useParams<{ tenantSlug: string }>();
  const tenantSlug = params.tenantSlug;
  const { updateFeatureFlag } = useDashboardSettings();
  const [isPending, startTransition] = useTransition();
  const [optimisticValue, setOptimisticValue] = useState(value);

  const handleCheckedChange = (checked: boolean) => {
    if (disabled) return;

    // Optimistic update
    setOptimisticValue(checked);
    updateFeatureFlag(featureFlagKey, checked);

    startTransition(async () => {
      const result = await updateTenantFeatureFlag({
        tenantSlug,
        key: featureFlagKey,
        value: checked,
      });

      if (isErr(result)) {
        // Revert optimistic update on error
        setOptimisticValue(!checked);
        updateFeatureFlag(featureFlagKey, !checked);

        if (result.error.code === ErrorCode.UNAUTHORIZED) {
          toast.error("You don't have permission to toggle this feature");
        } else {
          toast.error(result.error.message || "Failed to toggle feature flag");
        }
      } else {
        toast.success(`Feature ${checked ? "enabled" : "disabled"} successfully`);
      }
    });
  };

  return (
    <div className="flex items-start gap-3 rounded-lg border bg-background p-4">
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-4">
          <Label className="font-medium" htmlFor={featureFlagKey}>
            {title}
          </Label>
          <Switch
            id={featureFlagKey}
            checked={optimisticValue}
            onCheckedChange={handleCheckedChange}
            disabled={disabled || isPending}
          />
        </div>
        <p className="text-muted-foreground text-sm">{description}</p>
        {disabled && (
          <div className="text-muted-foreground text-sm mt-2 flex items-center gap-2">
            <LockIcon className="size-4" />
            <span>Contact your administrator to change this feature.</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default FeatureFlagToggle;
