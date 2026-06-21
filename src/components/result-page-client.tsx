"use client";

import {
  ArrowLeft,
  Download,
  FileDown,
  ImageDown,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { ActionTable } from "@/components/action-table";
import { KanbanBoard } from "@/components/kanban-board";
import { MindMap } from "@/components/mind-map";
import { SummaryCard } from "@/components/summary-card";
import { Button } from "@/components/ui/button";
import {
  exportActionsToCsv,
  exportElementToPng,
  exportReportToPdf,
} from "@/lib/export";
import { useAnalysisStore } from "@/store/analysis-store";

export function ResultPageClient() {
  const router = useRouter();
  const result = useAnalysisStore((state) => state.result);
  const reset = useAnalysisStore((state) => state.reset);
  const mindmapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!result) {
      router.replace("/");
    }
  }, [result, router]);

  if (!result) {
    return null;
  }

  async function handleExportPng() {
    const element = document.getElementById("mindmap-export");
    if (!element) return;
    await exportElementToPng(element, `meetingmind-mindmap-${Date.now()}.png`);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Nuova analisi
          </Link>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {result.mindmap.root}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {result.actions.length} action items · analisi completata
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportActionsToCsv(result.actions)}
          >
            <Download className="size-4" />
            CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPng}>
            <ImageDown className="size-4" />
            PNG Mind Map
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportReportToPdf(result)}
          >
            <FileDown className="size-4" />
            PDF Report
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              reset();
              router.push("/");
            }}
          >
            <RotateCcw className="size-4" />
            Reset
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SummaryCard summary={result.summary} />
        <ActionTable actions={result.actions} />
      </div>

      <div ref={mindmapRef}>
        <MindMap root={result.mindmap.root} topics={result.mindmap.children} />
      </div>

      <KanbanBoard />
    </div>
  );
}
