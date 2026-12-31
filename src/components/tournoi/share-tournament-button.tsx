"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShareTournamentButton({
  shareUrl,
  title,
  className,
}: {
  shareUrl: string;
  title: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onShare() {
    const absoluteUrl =
      shareUrl.startsWith("http://") || shareUrl.startsWith("https://")
        ? shareUrl
        : `${window.location.origin}${shareUrl.startsWith("/") ? "" : "/"}${shareUrl}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Rejoins le tournoi "${title}" sur NUNSMADA`,
          url: absoluteUrl,
        });
        return;
      } catch (error) {
        // L'utilisateur a annulé le partage natif : on retombe sur la copie.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Dernier recours: sélection manuelle via prompt.
      window.prompt("Copie ce lien de partage :", absoluteUrl);
    }
  }

  return (
    <Button type="button" variant="outline" onClick={onShare} className={className}>
      {copied ? <Check className="mr-2 h-4 w-4 text-emerald-400" /> : <Share2 className="mr-2 h-4 w-4" />}
      {copied ? "Lien copié" : "Partager"}
    </Button>
  );
}
