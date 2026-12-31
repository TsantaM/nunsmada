import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/components/shared/labels";
import type { TournamentStatus } from "@/db/schema/shared";

const STYLES: Record<TournamentStatus, string> = {
  open: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  in_progress: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  completed: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  cancelled: "border-zinc-500/40 bg-zinc-500/10 text-zinc-400",
};

export function StatusBadge({ status }: { status: TournamentStatus }) {
  return <Badge variant="outline" className={STYLES[status]}>{STATUS_LABELS[status]}</Badge>;
}
