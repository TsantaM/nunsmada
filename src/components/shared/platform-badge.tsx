import { Badge } from "@/components/ui/badge";
import { PLATFORM_LABELS, type Platform } from "@/db/schema/shared";

const COLORS: Record<Platform, string> = {
  pc: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  ps: "border-blue-500/40 bg-blue-500/10 text-blue-300",
  xbox: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  switch: "border-red-500/40 bg-red-500/10 text-red-300",
};

export function PlatformBadge({ platform, className }: { platform: Platform; className?: string }) {
  return <Badge variant="outline" className={COLORS[platform] + " " + (className ?? "")}>{PLATFORM_LABELS[platform]}</Badge>;
}
