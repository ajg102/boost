import { initDao, knex, Workflow } from "@boost/db";
import WorkflowHeader from "components/tenant/dashboard/workflows/workflow-header";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "components/ui/empty";
import { formatDistanceToNow } from "date-fns";
import { Trash2Icon, WorkflowIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

async function WorkflowsPage({ params }: { params: Promise<{ tenantSlug: string }> }) {
  const { tenantSlug } = await params;
  const db = knex();
  const dao = initDao(db);
  const tenant = await dao.tenant.getTenantBySlug(tenantSlug);
  if (!tenant) {
    notFound();
  }
  const workflows = await db<Workflow>("workflow")
    .where("tenant_id", tenant.id)
    .orderBy("created_at", "desc");

  return (
    <div className="flex flex-col h-full container mx-auto p-8">
      <WorkflowHeader tenantId={tenant.id} />
      <div className="flex flex-col w-full space-y-4">
        {workflows.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <WorkflowIcon />
              </EmptyMedia>
              <EmptyTitle>No Workflows Created</EmptyTitle>
              <EmptyDescription>
                Create a custom workflow to automate your business processes.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          workflows.map((workflow) => (
            <Link key={workflow.id} href={`/dashboard/workflows/${workflow.id}`} prefetch>
              <Card className="h-full p-4 sm:p-6 shadow-sm hover:shadow-md cursor-pointer transition-shadow duration-200 border-border/50">
                <CardContent className="flex flex-col h-full p-0">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="shrink-0 bg-muted p-2 rounded-md">
                      <WorkflowIcon />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle>{workflow.name}</CardTitle>
                      <CardDescription>
                        {workflow.description ?? "No description"} - Last updated:{" "}
                        {formatDistanceToNow(workflow.updated_at, { addSuffix: true })}
                      </CardDescription>
                    </div>
                    <div className="flex items-center justify-end">
                      <Button variant="ghost" size="icon" disabled={false} className="h-8 w-8">
                        <Trash2Icon className="size-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export default WorkflowsPage;
