import { Badge } from "@/components/ui/badge";
import { formatBestOf } from "@/lib/best-of";

export function BestOfBadge({ bestOf, className }: { bestOf: number; className?: string }) {
  return (
    <Badge variant="outline" className={className}>
      {formatBestOf(bestOf)}
    </Badge>
  );
}
