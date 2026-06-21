"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Kanban } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PRIORITY_LABELS, STATUS_COLUMNS, STATUS_LABELS } from "@/lib/export";
import type { ActionItem } from "@/lib/schemas/analysis-result";
import { cn } from "@/lib/utils";
import { useAnalysisStore } from "@/store/analysis-store";

interface KanbanCardProps {
  action: ActionItem;
  isOverlay?: boolean;
}

function KanbanCard({ action, isOverlay }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: action.id, data: { status: action.status } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-lg border bg-card p-3 shadow-sm",
        isDragging && "opacity-40",
        isOverlay && "shadow-lg ring-2 ring-primary/30"
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-0.5 cursor-grab text-muted-foreground hover:text-foreground"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-medium leading-snug">{action.task}</p>
          <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            <span>{action.owner ?? "N/A"}</span>
            <span>·</span>
            <span>{action.deadline ?? "N/A"}</span>
          </div>
          <Badge variant="secondary" className="text-[10px]">
            {PRIORITY_LABELS[action.priority]}
          </Badge>
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  actions,
}: {
  status: ActionItem["status"];
  actions: ActionItem[];
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-lg border bg-muted/30 p-3 transition-colors",
        isOver && "border-primary/50 bg-primary/5"
      )}
    >
      <h3 className="mb-3 text-sm font-semibold">
        {STATUS_LABELS[status]}
        <span className="ml-2 text-muted-foreground">({actions.length})</span>
      </h3>
      <SortableContext
        items={actions.map((action) => action.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="min-h-[120px] space-y-2">
          {actions.map((action) => (
            <KanbanCard key={action.id} action={action} />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

export function KanbanBoard() {
  const actions = useAnalysisStore((state) => state.result?.actions ?? []);
  const updateActionStatus = useAnalysisStore(
    (state) => state.updateActionStatus
  );
  const [activeId, setActiveId] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const columns = useMemo(() => {
    return STATUS_COLUMNS.reduce(
      (acc, status) => {
        acc[status] = actions.filter((action) => action.status === status);
        return acc;
      },
      {} as Record<ActionItem["status"], ActionItem[]>
    );
  }, [actions]);

  const activeAction = actions.find((action) => action.id === activeId);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(Number(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const actionId = Number(active.id);
    const overData = over.data.current as { status?: ActionItem["status"] } | undefined;
    let newStatus: ActionItem["status"] | undefined;

    if (STATUS_COLUMNS.includes(over.id as ActionItem["status"])) {
      newStatus = over.id as ActionItem["status"];
    } else if (overData?.status) {
      newStatus = overData.status;
    } else {
      const overAction = actions.find((action) => action.id === Number(over.id));
      newStatus = overAction?.status;
    }

    if (!newStatus) return;

    const current = actions.find((action) => action.id === actionId);
    if (current && current.status !== newStatus) {
      updateActionStatus(actionId, newStatus);
    }
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Kanban className="size-4 text-primary" />
          Kanban Board
        </CardTitle>
      </CardHeader>
      <CardContent>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid gap-4 md:grid-cols-3">
            {STATUS_COLUMNS.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                actions={columns[status]}
              />
            ))}
          </div>

          <DragOverlay>
            {activeAction ? (
              <KanbanCard action={activeAction} isOverlay />
            ) : null}
          </DragOverlay>
        </DndContext>
      </CardContent>
    </Card>
  );
}
