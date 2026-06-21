"use client";

import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo } from "react";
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

interface TreeNodeData {
  label: string;
  isRoot?: boolean;
}

function TreeNode({ data }: { data: TreeNodeData }) {
  return (
    <div
      className={`rounded-lg border px-3 py-2 text-xs shadow-sm ${
        data.isRoot
          ? "border-primary bg-primary text-primary-foreground font-semibold"
          : "border-border bg-card text-foreground"
      }`}
    >
      {!data.isRoot && (
        <Handle type="target" position={Position.Top} className="!bg-primary" />
      )}
      {data.label}
      <Handle type="source" position={Position.Bottom} className="!bg-primary" />
    </div>
  );
}

const nodeTypes = { treeNode: TreeNode };

function buildFlowElements(
  root: string,
  children: MindMapNode[]
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  let nodeId = 0;

  const rootId = `node-${nodeId++}`;
  nodes.push({
    id: rootId,
    type: "treeNode",
    data: { label: root, isRoot: true },
    position: { x: 0, y: 0 },
  });

  const horizontalGap = 220;
  const verticalGap = 90;

  function addChildren(
    parentId: string,
    items: MindMapNode[],
    depth: number,
    startX: number
  ): number {
    const count = items.length;
    let x = startX - ((count - 1) * horizontalGap) / 2;

    for (const item of items) {
      const id = `node-${nodeId++}`;
      nodes.push({
        id,
        type: "treeNode",
        data: { label: item.label },
        position: { x, y: depth * verticalGap },
      });
      edges.push({ id: `edge-${parentId}-${id}`, source: parentId, target: id });
      x += horizontalGap;

      if (item.children?.length) {
        addChildren(id, item.children, depth + 1, x - horizontalGap);
      }
    }

    return count;
  }

  addChildren(rootId, children, 1, 0);

  return { nodes, edges };
}

export function MindMap({ root, topics }: MindMapProps) {
  const { nodes, edges } = useMemo(
    () => buildFlowElements(root, topics),
    [root, topics]
  );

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
          className="h-[420px] w-full overflow-hidden rounded-lg border bg-muted/20"
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            nodesDraggable
            nodesConnectable={false}
            elementsSelectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={16} size={1} />
            <Controls showInteractive={false} />
            <MiniMap
              nodeColor={(node) => {
                const data = node.data as unknown as TreeNodeData;
                return data.isRoot ? "#6366f1" : "#e2e8f0";
              }}
              maskColor="rgba(0,0,0,0.08)"
            />
          </ReactFlow>
        </div>
      </CardContent>
    </Card>
  );
}
