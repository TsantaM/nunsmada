import { BrandLogo } from "@/components/layout/brand-logo";

export function Footer() {
  return (
    <footer className="border-t border-border/80 py-8 text-center text-sm text-muted-foreground">
      <div className="flex justify-center">
        <BrandLogo size="sm" />
      </div>
      <p className="mt-3">
        NUNSMADA — Communauté e-sport Madagascar · Naruto x Boruto: Ultimate Ninja Storm Connections
      </p>
      <p className="mt-1 text-xs text-muted-foreground/70">
        Barème et bonus Major modifiables dans <code>src/lib/points.ts</code>
      </p>
    </footer>
  );
}
