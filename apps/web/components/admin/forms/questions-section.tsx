"use client";

import { FormFieldType } from "@boost/types";
import QuestionEditorCard from "components/admin/forms/question-editor-card";
import { Button } from "components/ui/button";
import { Plus } from "lucide-react";

export interface Question {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder: string | null;
  required: boolean;
  options: string[] | null;
}

interface QuestionsSectionProps {
  questions: Question[];
  onAddTop: () => void;
  onAddBottom: () => void;
  onAddAt: (index: number) => void;
  onChangeAt: (index: number, updates: Partial<Question>) => void;
  onDeleteAt: (index: number) => void;
}

export default function QuestionsSection({
  questions,
  onAddTop,
  onAddBottom,
  onAddAt,
  onChangeAt,
  onDeleteAt,
}: QuestionsSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Questions</h3>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onAddTop}>
            <Plus className="h-4 w-4 mr-1" /> Add Top
          </Button>
          <Button size="sm" onClick={onAddBottom}>
            <Plus className="h-4 w-4 mr-1" /> Add Bottom
          </Button>
        </div>
      </div>

      {questions.map((q, index) => (
        <div key={q.id} className="group">
          {index > 0 && (
            <div className="relative my-2">
              <div className="h-px bg-border" />
              <div className="absolute inset-0 flex justify-center">
                <Button
                  size="sm"
                  variant="ghost"
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 -mt-3 bg-background"
                  onClick={() => onAddAt(index)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add here
                </Button>
              </div>
            </div>
          )}

          <QuestionEditorCard
            type={q.type}
            label={q.label}
            placeholder={q.placeholder}
            required={q.required}
            options={q.options}
            onChange={(updates) => onChangeAt(index, updates)}
            onDelete={() => onDeleteAt(index)}
          />
        </div>
      ))}

      <div className="flex justify-end">
        <Button size="sm" onClick={onAddBottom}>
          <Plus className="h-4 w-4 mr-1" /> Add Question
        </Button>
      </div>
    </div>
  );
}
