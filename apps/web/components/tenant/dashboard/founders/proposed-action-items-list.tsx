"use client";

import type { FounderActionItem, JourneyTodo } from "@boost/types";
import { promoteJourneyTodo } from "app/actions/founders/promoteJourneyTodo";
import { rejectJourneyTodo } from "app/actions/founders/rejectJourneyTodo";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent } from "components/ui/card";
import { ArrowUp, X } from "lucide-react";
import { isErr } from "models/error/utils";
import { toast } from "sonner";

interface ProposedActionItemsListProps {
  todos: JourneyTodo[];
  tenantSlug: string;
  founderProfileId: string;
  userId: string;
  onPromoted?: (actionItem?: FounderActionItem) => void;
  onRejected?: (rejectedTodoId: string) => void;
}

export function ProposedActionItemsList({
  todos,
  tenantSlug,
  founderProfileId,
  userId,
  onPromoted,
  onRejected,
}: ProposedActionItemsListProps) {
  const handlePromote = async (todo: JourneyTodo) => {
    const result = await promoteJourneyTodo({
      tenantSlug,
      founderProfileId,
      journeyTodoId: todo.id,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to promote todo");
      return;
    }

    toast.success("Todo promoted to action item");
    onPromoted?.(result.data?.actionItem);
  };

  const handleReject = async (todo: JourneyTodo) => {
    const result = await rejectJourneyTodo({
      tenantSlug,
      userId,
      journeyTodoId: todo.id,
    });

    if (isErr(result)) {
      toast.error(result.error.message || "Failed to reject todo");
      return;
    }

    toast.success("Todo rejected");
    onRejected?.(todo.id);
  };

  if (todos.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground text-center py-8">
            No proposed action items from journey todos.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {todos.map((todo) => (
        <Card key={todo.id}>
          <CardContent className="pt-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium">{todo.title}</h4>
                  <Badge variant="secondary">Priority {todo.rank}</Badge>
                </div>
                {todo.description && (
                  <p className="text-sm text-muted-foreground">{todo.description}</p>
                )}
                {todo.due_at && (
                  <p className="text-xs text-muted-foreground">
                    Due: {new Date(todo.due_at).toLocaleDateString()}
                  </p>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePromote(todo)}
                  className="shrink-0"
                >
                  <ArrowUp className="h-4 w-4 mr-2" />
                  Promote
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleReject(todo)}
                  className="shrink-0"
                >
                  <X className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
