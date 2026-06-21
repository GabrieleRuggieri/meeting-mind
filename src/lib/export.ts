import type { ActionItem, AnalysisResult } from "@/lib/schemas/analysis-result";

export function exportActionsToCsv(actions: ActionItem[]): void {
  const headers = ["#", "Task", "Owner", "Deadline", "Priorità", "Stato"];
  const rows = actions.map((action) => [
    action.id,
    action.task,
    action.owner ?? "[da assegnare]",
    action.deadline ?? "[da definire]",
    action.priority,
    action.status,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");

  downloadBlob(
    new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" }),
    `meetingmind-actions-${timestamp()}.csv`
  );
}

export async function exportElementToPng(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const { toPng } = await import("html-to-image");
  const dataUrl = await toPng(element, {
    backgroundColor: "#ffffff",
    pixelRatio: 2,
  });

  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

export async function exportReportToPdf(
  result: AnalysisResult
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const margin = 20;
  let y = margin;

  doc.setFontSize(18);
  doc.text("MeetingMind — Report Riunione", margin, y);
  y += 12;

  doc.setFontSize(14);
  doc.text(result.mindmap.root, margin, y);
  y += 10;

  doc.setFontSize(11);
  doc.text("Summary", margin, y);
  y += 6;
  const summaryLines = doc.splitTextToSize(result.summary, 170);
  doc.setFontSize(10);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 5 + 8;

  doc.setFontSize(11);
  doc.text("Action Items", margin, y);
  y += 8;

  doc.setFontSize(9);
  for (const action of result.actions) {
    if (y > 270) {
      doc.addPage();
      y = margin;
    }
    const line = `${action.id}. ${action.task} | ${action.owner ?? "N/A"} | ${action.deadline ?? "N/A"} | ${action.priority}`;
    const lines = doc.splitTextToSize(line, 170);
    doc.text(lines, margin, y);
    y += lines.length * 4 + 3;
  }

  doc.save(`meetingmind-report-${timestamp()}.pdf`);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function timestamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export const PRIORITY_LABELS: Record<ActionItem["priority"], string> = {
  alta: "Alta",
  media: "Media",
  bassa: "Bassa",
};

export const STATUS_LABELS: Record<ActionItem["status"], string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export const STATUS_COLUMNS: ActionItem["status"][] = [
  "todo",
  "in_progress",
  "done",
];
