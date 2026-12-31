import Image from "next/image";
import type { Character } from "@/lib/characters";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-9 w-9 rounded-md",
  md: "h-12 w-12 rounded-lg",
  lg: "h-16 w-16 rounded-xl sm:h-20 sm:w-20",
};

/**
 * Affiche le portrait du personnage s'il a été déposé dans public/characters/<id>.png,
 * sinon un placeholder SVG généré par /api/characters/[id]/image.
 */
export function CharacterPortrait({
  character,
  size = "md",
  className,
}: {
  character: Character;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden border border-border/80 bg-card",
        SIZES[size],
        className,
      )}
    >
      <Image
        src={character.image}
        alt={character.name}
        fill
        unoptimized
        sizes="80px"
        className="object-cover"
      />
    </div>
  );
}
