import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ActionItem } from "@/lib/schemas/analysis-result";
import { cn } from "@/lib/utils";
import { ListChecks } from "lucide-react";

interface ActionListProps {
  actions: ActionItem[];
}

const PRIORITY_LABELS: Record<ActionItem["priority"], string> = {
  alta: "Alta",
  media: "Media",
  bassa: "Bassa",
};

const priorityVariant: Record<
  ActionItem["priority"],
  "default" | "secondary" | "outline"
> = {
  alta: "default",
  media: "secondary",
  bassa: "outline",
};

export function ActionList({ actions }: ActionListProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <ListChecks className="size-4 text-primary" />
          Action Items
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[540px] text-left text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="pb-2 pr-3 font-medium">#</th>
              <th className="pb-2 pr-3 font-medium">Task</th>
              <th className="pb-2 pr-3 font-medium">Owner</th>
              <th className="pb-2 pr-3 font-medium">Deadline</th>
              <th className="pb-2 font-medium">Priorità</th>
            </tr>
          </thead>
          <tbody>
            {actions.map((action) => (
              <tr key={action.id} className="border-b border-border/60">
                <td className="py-3 pr-3 align-top text-muted-foreground">
                  {action.id}
                </td>
                <td className="py-3 pr-3 align-top font-medium">
                  {action.task}
                </td>
                <td
                  className={cn(
                    "py-3 pr-3 align-top",
                    !action.owner && "italic text-muted-foreground"
                  )}
                >
                  {action.owner ?? "[da assegnare]"}
                </td>
                <td
                  className={cn(
                    "py-3 pr-3 align-top",
                    !action.deadline && "italic text-muted-foreground"
                  )}
                >
                  {action.deadline ?? "[da definire]"}
                </td>
                <td className="py-3 align-top">
                  <Badge variant={priorityVariant[action.priority]}>
                    {PRIORITY_LABELS[action.priority]}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
