"use client";
import { Form } from "@boost/types";
import { Badge } from "components/ui/badge";
import { cn } from "lib/utils";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

interface VersionsListProps {
  forms: Form[];
}

const VersionsList = ({ forms }: VersionsListProps) => {
  const searchParams = useSearchParams();
  const params = useParams();
  const tenantId = params.tenantId || "";
  const activeVersionId = searchParams.get("v") || "";
  return (
    <div className="divide-y">
      {forms.map((v) => (
        <Link
          key={v.id}
          href={`/admin/${tenantId}/forms/${v.slug}?v=${v.id}`}
          className={cn(
            "flex items-center justify-between p-3 pl-6 cursor-pointer transition-colors",
            activeVersionId === v.id ? "bg-accent/40" : "hover:bg-accent/20"
          )}
        >
          <div className="flex items-center gap-2">
            <span className="text-sm">v{v.version}</span>
            {v.state === "published" ? (
              <Badge variant="default">live</Badge>
            ) : (
              <Badge variant="secondary">draft</Badge>
            )}
          </div>
          <div className="text-xs text-muted-foreground truncate max-w-[160px]">{v.title}</div>
        </Link>
      ))}
    </div>
  );
};

export default VersionsList;
