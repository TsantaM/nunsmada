import Image from "next/image";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-6",
  md: "h-9",
  lg: "h-12",
  xl: "h-16 sm:h-20",
} as const;

/** Wordmark officiel NUNSMADA (découpe transparente de public/logo.png). */
export function BrandLogo({
  size = "md",
  priority = false,
  className,
}: {
  size?: keyof typeof SIZES;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src="/logo-wordmark.png"
      alt="NUNSMADA"
      width={895}
      height={275}
      priority={priority}
      className={cn("w-auto object-contain", SIZES[size], className)}
    />
  );
}
