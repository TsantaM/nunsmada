import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, type Role } from "@/db/schema/shared";

const STYLES: Record<Role, string> = {
  player: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  organizer: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  admin: "border-violet-500/40 bg-violet-500/10 text-violet-300",
};

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  return (
    <Badge variant="outline" className={`${STYLES[role]}${className ? ` ${className}` : ""}`}>
      {ROLE_LABELS[role]}
    </Badge>
  );
}
