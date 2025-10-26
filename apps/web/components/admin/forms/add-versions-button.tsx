"use client";
import { createVersion } from "app/actions/admin/forms/saveForm";
import { Button } from "components/ui/button";
import { FilePlus } from "lucide-react";
import { isErr } from "models/error/utils";
import { redirect, useParams, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const AddVersionButton = () => {
  const params = useParams();
  const sp = useSearchParams();

  const onAddVersion = async () => {
    const tenantId = params.tenantId as string;
    const slug = params.slug as string;
    const maybeFromPreviousId = sp.get("v");
    if (!tenantId || !slug) {
      toast.error("Tenant or slug not found");
      return;
    }
    const saved = await createVersion({
      tenantId,
      slug,
      fromPreviousId: maybeFromPreviousId ?? undefined,
    });

    if (isErr(saved)) {
      toast.error(saved.error.message);
      return;
    }

    toast.success("Created new version");
    redirect(`/admin/${tenantId}/forms/${slug}?v=${saved.data.id}`);
  };

  return (
    <div className="flex gap-2">
      <Button size="sm" onClick={onAddVersion} className="cursor-pointer">
        <FilePlus className="h-4 w-4 mr-1" /> New Version
      </Button>
    </div>
  );
};

export default AddVersionButton;
