import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <BrandLogo size="md" />
      <h2 className="text-2xl font-bold">Page introuvable</h2>
      <p className="text-muted-foreground">Ce joueur ou cette page n&apos;existe pas.</p>
      <Link href="/"><Button>Retour à l&apos;accueil</Button></Link>
    </div>
  );
}
