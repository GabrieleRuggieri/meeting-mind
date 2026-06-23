import type { ActionItem, AnalysisResult, MindMapNode } from "@/lib/schemas/analysis-result";

const PRIORITY_LABELS: Record<ActionItem["priority"], string> = {
  alta: "Alta",
  media: "Media",
  bassa: "Bassa",
};

export function exportActionsToCsv(actions: ActionItem[]): void {
  const headers = ["#", "Task", "Owner", "Deadline", "Priorità"];
  const rows = actions.map((action) => [
    action.id,
    action.task,
    action.owner ?? "[da assegnare]",
    action.deadline ?? "[da definire]",
    PRIORITY_LABELS[action.priority],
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

  const response = await fetch(dataUrl);
  const blob = await response.blob();
  triggerDownload(blob, filename);
}

export async function exportReportToPdf(result: AnalysisResult): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.text(title, margin, y);
    y += 8;
  };

  const drawParagraph = (text: string, fontSize = 10) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(60, 60, 60);
    const lines = doc.splitTextToSize(text, contentWidth) as string[];
    for (const line of lines) {
      ensureSpace(5);
      doc.text(line, margin, y);
      y += 5;
    }
    y += 4;
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text("MeetingMind — Report Riunione", margin, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(80, 80, 80);
  const titleLines = doc.splitTextToSize(result.mindmap.root, contentWidth) as string[];
  for (const line of titleLines) {
    doc.text(line, margin, y);
    y += 5.5;
  }

  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Generato il ${new Date().toLocaleDateString("it-IT")} · ${result.actions.length} action items`,
    margin,
    y
  );
  y += 10;

  // Summary
  drawSectionTitle("Summary");
  drawParagraph(result.summary);

  // Mind map
  drawSectionTitle("Mappa concettuale");
  drawMindMapTree(doc, result.mindmap.root, result.mindmap.children, {
    margin,
    contentWidth,
    ensureSpace,
    getY: () => y,
    setY: (next) => {
      y = next;
    },
  });

  // Actions
  drawSectionTitle("Action items");
  for (const action of result.actions) {
    ensureSpace(18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 40);
    doc.text(`${action.id}. ${action.task}`, margin, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    const meta = `Owner: ${action.owner ?? "Da assegnare"}  ·  Deadline: ${action.deadline ?? "Da definire"}  ·  Priorità: ${PRIORITY_LABELS[action.priority]}`;
    const metaLines = doc.splitTextToSize(meta, contentWidth) as string[];
    for (const line of metaLines) {
      ensureSpace(4.5);
      doc.text(line, margin + 4, y);
      y += 4.5;
    }
    y += 3;
  }

  const blob = doc.output("blob");
  triggerDownload(blob, `meetingmind-report-${timestamp()}.pdf`);
}

function drawMindMapTree(
  doc: import("jspdf").jsPDF,
  root: string,
  topics: MindMapNode[],
  ctx: {
    margin: number;
    contentWidth: number;
    ensureSpace: (needed: number) => void;
    getY: () => number;
    setY: (y: number) => void;
  }
) {
  let y = ctx.getY();

  const writeLine = (text: string, bold = false, size = 9.5) => {
    ctx.ensureSpace(5);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(bold ? 40 : 70, bold ? 40 : 70, bold ? 40 : 70);
    const lines = doc.splitTextToSize(text, ctx.contentWidth) as string[];
    for (const line of lines) {
      ctx.ensureSpace(5);
      doc.text(line, ctx.margin, y);
      y += 5;
    }
  };

  writeLine(root, true, 10.5);
  y += 1;

  for (const topic of topics) {
    writeLine(`• ${topic.label}`, true);
    if (topic.children?.length) {
      for (const child of topic.children) {
        writeLine(`   – ${child.label}`);
      }
    }
    y += 1;
  }

  ctx.setY(y + 2);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();

  requestAnimationFrame(() => {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  triggerDownload(blob, filename);
}

function timestamp(): string {
  return new Date().toISOString().slice(0, 10);
}
