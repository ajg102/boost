"use client";

import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader } from "components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "components/ui/table";
import { Textarea } from "components/ui/textarea";
import { formatDistanceToNow } from "date-fns";
import { ChevronsUpDown } from "lucide-react";
import { useForm } from "react-hook-form";
import type { ProgramDiscoveryStatus } from "types/db";
import { useCandidateStatusAction } from "./use-candidate-status-action";

interface CandidateFormData {
  candidateId: string;
  status: ProgramDiscoveryStatus;
  notes?: string;
}

interface DiscoveryRunCardProps {
  run: {
    id: string;
    tenant_id: string;
    domain: string;
    sitemap_url: string;
    keywords: string[];
    parameters_json: Record<string, unknown>;
    estimated_cost: string | null;
    created_at: string;
    updated_at: string;
  };
  candidates: {
    id: string;
    run_id: string;
    tenant_id: string;
    url: string;
    source: string;
    score: number;
    matched_keywords: string[];
    raw_metadata_json: Record<string, unknown>;
    status: ProgramDiscoveryStatus;
    reviewed_by: string | null;
    reviewed_at: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
  }[];
}

interface CandidateRowProps {
  candidate: {
    id: string;
    run_id: string;
    tenant_id: string;
    url: string;
    source: string;
    score: number;
    matched_keywords: string[];
    raw_metadata_json: Record<string, unknown>;
    status: ProgramDiscoveryStatus;
    reviewed_by: string | null;
    reviewed_at: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
  };
  isPending: boolean;
  onStatusUpdate: (data: CandidateFormData) => void;
}

function CandidateRow({ candidate, isPending, onStatusUpdate }: CandidateRowProps) {
  const { register, handleSubmit, setValue, watch } = useForm<CandidateFormData>({
    defaultValues: {
      candidateId: candidate.id,
      status: candidate.status,
      notes: candidate.notes || "",
    },
  });

  const onSubmit = (data: CandidateFormData) => {
    onStatusUpdate(data);
  };

  const handleStatusClick = (status: ProgramDiscoveryStatus) => {
    setValue("status", status);
    handleSubmit(onSubmit)();
  };

  return (
    <TableRow>
      <TableCell className="w-64 max-w-md">
        <a
          href={candidate.url}
          className="block  [overflow-wrap:anywhere] whitespace-normal text-blue-600 underline-offset-2 hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          {candidate.url}
        </a>
      </TableCell>
      <TableCell>{candidate.score}</TableCell>
      <TableCell className="break-words">
        <div className="flex flex-wrap gap-1">
          {candidate.matched_keywords.map((keyword, idx) => (
            <Badge
              key={`${candidate.id}-${keyword}-${idx}`}
              variant="secondary"
              className="text-xs"
            >
              {keyword}
            </Badge>
          ))}
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="capitalize">
          {candidate.status}
        </Badge>
      </TableCell>
      <TableCell className="break-words">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-2">
          <input type="hidden" {...register("candidateId")} />
          <Textarea
            {...register("notes")}
            placeholder="Add optional reviewer notes"
            className="min-h-[60px]"
            disabled={isPending}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => handleStatusClick("approved")}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={isPending}
            >
              Approve
            </Button>
            <Button
              type="button"
              onClick={() => handleStatusClick("pending")}
              size="sm"
              variant="outline"
              className="border-amber-500 text-amber-500 hover:bg-amber-50"
              disabled={isPending}
            >
              Reset
            </Button>
            <Button
              type="button"
              onClick={() => handleStatusClick("ignored")}
              size="sm"
              variant="outline"
              className="border-slate-500 text-slate-500 hover:bg-slate-50"
              disabled={isPending}
            >
              Ignore
            </Button>
            <Button
              type="button"
              onClick={() => handleStatusClick("planned")}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={isPending || candidate.status === "planned"}
            >
              Queue plan
            </Button>
            <Button
              type="button"
              onClick={() => handleStatusClick("rejected")}
              size="sm"
              variant="destructive"
              disabled={isPending}
            >
              Reject
            </Button>
          </div>
        </form>
      </TableCell>
      <TableCell className="text-xs text-muted-foreground">
        {formatDistanceToNow(new Date(candidate.created_at), { addSuffix: true })}
      </TableCell>
    </TableRow>
  );
}

export function DiscoveryRunCard({ run, candidates }: DiscoveryRunCardProps) {
  const { updateCandidateStatus, isPending } = useCandidateStatusAction();
  const createdAgo = formatDistanceToNow(new Date(run.created_at), { addSuffix: true });

  const handleStatusUpdate = (data: CandidateFormData) => {
    const formData = new FormData();
    formData.set("candidateId", data.candidateId);
    formData.set("status", data.status);
    if (data.notes) {
      formData.set("notes", data.notes);
    }
    updateCandidateStatus(formData);
  };
  return (
    <Collapsible>
      <Card className="p-0 overflow-hidden">
        <CollapsibleTrigger asChild>
          <CardHeader className="space-y-1 relative hover:bg-muted cursor-pointer p-6">
            <p className="text-sm text-muted-foreground">{run.domain}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Run ID:</span>
              <Badge variant="secondary" className="text-xs">
                {run.id}
              </Badge>
              <span>•</span>
              <span>
                Sitemap: <code className="text-xs">{run.sitemap_url}</code>
              </span>
              <span>•</span>
              <span>Keywords: {run.keywords.join(", ")}</span>
              <span>•</span>
              <span>{createdAgo}</span>
            </div>
            <ChevronsUpDown className="h-4 w-4 text-muted-foreground absolute right-4 top-[50%] translate-y-[-50%]" />
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-48 max-w-48">URL</TableHead>
                  <TableHead className="w-16">Score</TableHead>
                  <TableHead className="w-32">Keywords</TableHead>
                  <TableHead className="w-24">Status</TableHead>
                  <TableHead>Notes &amp; Actions</TableHead>
                  <TableHead className="w-24">Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {candidates.map((candidate) => (
                  <CandidateRow
                    key={candidate.id}
                    candidate={candidate}
                    isPending={isPending}
                    onStatusUpdate={handleStatusUpdate}
                  />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
