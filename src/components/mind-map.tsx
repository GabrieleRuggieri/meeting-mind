"use client";

import { GitBranch } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MindMapNode } from "@/lib/schemas/analysis-result";

interface MindMapProps {
  root: string;
  topics: MindMapNode[];
}

function TopicBlock({ topic }: { topic: MindMapNode }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-sm font-semibold text-foreground">{topic.label}</p>
      {topic.children && topic.children.length > 0 && (
        <ul className="mt-2 space-y-1 border-l-2 border-primary/20 pl-3">
          {topic.children.map((child, index) => (
            <li
              key={`${child.label}-${index}`}
              className="text-sm text-muted-foreground"
            >
              {child.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MindMap({ root, topics }: MindMapProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <GitBranch className="size-4 text-primary" />
          Mind Map
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          id="mindmap-export"
          className="space-y-4 rounded-lg border bg-muted/20 p-5"
        >
          <div className="rounded-lg border border-primary/30 bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground">
            {root}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {topics.map((topic, index) => (
              <TopicBlock key={`${topic.label}-${index}`} topic={topic} />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
