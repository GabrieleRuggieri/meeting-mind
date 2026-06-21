import { z } from "zod";

export const PrioritySchema = z.enum(["alta", "media", "bassa"]);
export const ActionStatusSchema = z.enum(["todo", "in_progress", "done"]);

export type MindMapNode = {
  label: string;
  children?: MindMapNode[];
};

export const MindMapNodeSchema: z.ZodType<MindMapNode> = z.lazy(() =>
  z.object({
    label: z.string().min(1),
    children: z.array(MindMapNodeSchema).optional(),
  })
);

export const ActionItemSchema = z.object({
  id: z.number().int().positive(),
  task: z.string().min(1),
  owner: z.string().nullable(),
  deadline: z.string().nullable(),
  priority: PrioritySchema,
  status: ActionStatusSchema.default("todo"),
});

export const AnalysisResultSchema = z.object({
  summary: z.string().min(1).max(800),
  mindmap: z.object({
    root: z.string().min(1),
    children: z.array(MindMapNodeSchema),
  }),
  actions: z.array(ActionItemSchema).min(1),
});

export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type ActionItem = z.infer<typeof ActionItemSchema>;
export type Priority = z.infer<typeof PrioritySchema>;
export type ActionStatus = z.infer<typeof ActionStatusSchema>;

export const AnalyzeRequestSchema = z.object({
  text: z.string().min(20, "Il testo deve contenere almeno 20 caratteri").max(100_000),
});

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = [
  "text/plain",
  "text/markdown",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;
