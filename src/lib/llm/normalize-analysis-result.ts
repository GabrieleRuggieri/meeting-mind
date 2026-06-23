import type { z } from "zod";

import {
  AnalysisResultSchema,
  type AnalysisResult,
  type Priority,
  type ActionStatus,
} from "@/lib/schemas/analysis-result";

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function nullIfEmpty(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

function normalizePriority(value: unknown): Priority {
  if (typeof value !== "string") return "media";
  const v = value.toLowerCase().trim();
  if (["alta", "high", "urgent", "urgente", "h"].includes(v)) return "alta";
  if (["bassa", "low", "bassa priorità", "l"].includes(v)) return "bassa";
  return "media";
}

function normalizeStatus(value: unknown): ActionStatus {
  if (typeof value !== "string") return "todo";
  const v = value.toLowerCase().trim().replace(/\s+/g, "_");
  if (["in_progress", "in-progress", "doing", "wip", "progress"].includes(v)) {
    return "in_progress";
  }
  if (["done", "completed", "complete", "completato"].includes(v)) {
    return "done";
  }
  return "todo";
}

function normalizeId(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return fallback;
}

function normalizeMindMapLeaf(value: unknown): { label: string } | null {
  const record = asRecord(value);
  if (!record) return null;

  const label =
    typeof record.label === "string"
      ? record.label.trim()
      : typeof record.name === "string"
        ? record.name.trim()
        : "";

  return label ? { label } : null;
}

function normalizeMindMapSubTopic(
  value: unknown
): NonNullable<AnalysisResult["mindmap"]["children"][number]["children"]>[number] | null {
  const record = asRecord(value);
  if (!record) return null;

  const label =
    typeof record.label === "string"
      ? record.label.trim()
      : typeof record.name === "string"
        ? record.name.trim()
        : "";

  if (!label) return null;

  const children = Array.isArray(record.children)
    ? record.children
        .map(normalizeMindMapLeaf)
        .filter((node): node is { label: string } => node !== null)
        .slice(0, 8)
    : undefined;

  return children && children.length > 0 ? { label, children } : { label };
}

function normalizeMindMapNode(
  value: unknown
): AnalysisResult["mindmap"]["children"][number] | null {
  const record = asRecord(value);
  if (!record) return null;

  const label =
    typeof record.label === "string"
      ? record.label.trim()
      : typeof record.name === "string"
        ? record.name.trim()
        : typeof record.title === "string"
          ? record.title.trim()
          : "";

  if (!label) return null;

  const rawChildren = Array.isArray(record.children) ? record.children : [];
  const children: NonNullable<
    AnalysisResult["mindmap"]["children"][number]["children"]
  > = [];

  for (const child of rawChildren) {
    if (children.length >= 8) break;

    const sub = normalizeMindMapSubTopic(child);
    if (sub) {
      children.push(sub);
      continue;
    }

    const leaf = normalizeMindMapLeaf(child);
    if (leaf) {
      children.push({ label: leaf.label });
    }
  }

  return children.length > 0 ? { label, children } : { label };
}

function normalizeMindMap(value: unknown): AnalysisResult["mindmap"] {
  const record = asRecord(value);
  if (!record) {
    return { root: "Riunione", children: [] };
  }

  const root =
    typeof record.root === "string" && record.root.trim()
      ? record.root.trim()
      : typeof record.title === "string" && record.title.trim()
        ? record.title.trim()
        : "Riunione";

  const children = Array.isArray(record.children)
    ? record.children
        .map(normalizeMindMapNode)
        .filter((node): node is NonNullable<typeof node> => node !== null)
        .slice(0, 8)
    : [];

  return { root, children };
}

function normalizeActions(value: unknown): AnalysisResult["actions"] {
  if (!Array.isArray(value)) {
    return [
      {
        id: 1,
        task: "Rivedere gli appunti della riunione",
        owner: null,
        deadline: null,
        priority: "media",
        status: "todo",
      },
    ];
  }

  const actions = value
    .map((item, index) => {
      const record = asRecord(item);
      if (!record) return null;

      const task =
        typeof record.task === "string"
          ? record.task.trim()
          : typeof record.action === "string"
            ? record.action.trim()
            : typeof record.description === "string"
              ? record.description.trim()
              : "";

      if (!task) return null;

      return {
        id: normalizeId(record.id, index + 1),
        task,
        owner: nullIfEmpty(record.owner ?? record.assignee),
        deadline: nullIfEmpty(record.deadline ?? record.due_date),
        priority: normalizePriority(record.priority),
        status: normalizeStatus(record.status),
      };
    })
    .filter((action): action is NonNullable<typeof action> => action !== null);

  if (actions.length === 0) {
    return [
      {
        id: 1,
        task: "Rivedere gli appunti della riunione",
        owner: null,
        deadline: null,
        priority: "media",
        status: "todo",
      },
    ];
  }

  return actions.map((action, index) => ({
    ...action,
    id: index + 1,
  }));
}

/** Corregge risposte JSON dei modelli free prima della validazione Zod. */
export function normalizeAnalysisResult(raw: unknown): unknown {
  const record = asRecord(raw);
  if (!record) return raw;

  const summary =
    typeof record.summary === "string"
      ? record.summary.trim().slice(0, 800)
      : typeof record.sintesi === "string"
        ? record.sintesi.trim().slice(0, 800)
        : "";

  return {
    summary: summary || "Sintesi non disponibile.",
    mindmap: normalizeMindMap(record.mindmap ?? record.mind_map),
    actions: normalizeActions(record.actions ?? record.action_items),
  };
}

export function parseAnalysisResult(
  raw: unknown
): { success: true; data: AnalysisResult } | { success: false; error: z.ZodError } {
  const normalized = normalizeAnalysisResult(raw);
  const parsed = AnalysisResultSchema.safeParse(normalized);
  if (parsed.success) {
    return { success: true, data: parsed.data };
  }
  return { success: false, error: parsed.error };
}
