"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { MatchDetailsDialog } from "@/components/tournoi/match-details-dialog";
import { ScoreDialog } from "@/components/tournoi/score-dialog";
import { getMatchLabel } from "@/lib/brackets";
import type { BracketData, BracketMatch } from "@/lib/queries/brackets";

export function BracketMatchCard({
  match,
  matchNumber,
  pendingSlots,
  upperRounds,
  format,
  canEdit,
}: {
  match: BracketMatch;
  matchNumber: number;
  pendingSlots: [string | null, string | null];
  upperRounds: number;
  format: BracketData["tournament"]["format"];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const label = getMatchLabel(
    match.bracketSide,
    match.round,
    match.matchNumber,
    upperRounds,
    format,
  );
  const isGrandFinal = match.bracketSide === "grand_final";

  /** Ignore le clic s'il s'agit d'un glissement du canvas (drag-to-pan). */
  function openDetailsIfClick(event: React.MouseEvent) {
    const start = pointerStart.current;
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
    setDetailsOpen(true);
  }

  return (
    <div className="w-52 shrink-0 sm:w-56">
      <div className="mb-1 flex items-baseline gap-1.5 text-[10px] leading-none">
        <span className="font-medium text-muted-foreground">Match {matchNumber}</span>
        {label.isFinals && (
          <span className="truncate text-orange-300/80">{label.title}</span>
        )}
      </div>

      <div
        className={`overflow-hidden rounded border bg-card/80 text-xs ${
          label.isFinals ? "border-orange-500/50" : "border-border/70"
        }`}
      >
        <div
          role="button"
          tabIndex={0}
          aria-label={`Voir les détails du match ${matchNumber}`}
          title="Voir les détails du combat et les équipes utilisées"
          onPointerDown={(event) => {
            pointerStart.current = { x: event.clientX, y: event.clientY };
          }}
          onClick={openDetailsIfClick}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setDetailsOpen(true);
            }
          }}
          className="cursor-pointer outline-none transition-colors hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {[
            { player: match.player1, score: match.score1, bye: match.slot1Bye },
            { player: match.player2, score: match.score2, bye: match.slot2Bye },
          ].map((slot, i) => {
            const isWinner = slot.player !== null && match.winnerId === slot.player.id;
            return (
              <div
                key={i}
                className={`flex items-center justify-between gap-2 px-2 py-1.5 ${
                  i === 0 ? "border-b border-border/50" : ""
                } ${isWinner ? "bg-orange-500/10" : ""}`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  {isGrandFinal && (
                    <span className="shrink-0 text-[9px] font-semibold uppercase text-muted-foreground/70">
                      {i === 0 ? "W" : "L"}
                    </span>
                  )}
                  <span
                    className={`min-w-0 truncate ${
                      isWinner ? "font-semibold text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {slot.player ? (
                      slot.player.username ? (
                        <Link
                          href={`/joueurs/${slot.player.username}`}
                          onClick={(event) => event.stopPropagation()}
                          className="hover:underline"
                        >
                          {slot.player.displayName}
                        </Link>
                      ) : (
                        slot.player.displayName
                      )
                    ) : slot.bye ? (
                      <span className="italic">BYE</span>
                    ) : (
                      <span className="italic text-muted-foreground/70">
                        {pendingSlots[i] ?? "—"}
                      </span>
                    )}
                  </span>
                </span>
                <span
                  className={`w-5 shrink-0 text-right font-mono text-[11px] ${
                    isWinner ? "font-bold text-orange-300" : "text-muted-foreground"
                  }`}
                >
                  {slot.score ?? ""}
                </span>
              </div>
            );
          })}
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`Modifier le score du match ${matchNumber}`}
            className="flex w-full items-center justify-center gap-1 border-t border-border/50 py-1 text-[10px] text-muted-foreground/80 transition-colors hover:bg-muted/40 hover:text-orange-300"
          >
            <Pencil className="h-2.5 w-2.5" />
            Score
          </button>
        )}
      </div>

      <MatchDetailsDialog
        match={match}
        matchNumber={matchNumber}
        roundTitle={label.title}
        pendingSlots={pendingSlots}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />

      {canEdit && (
        <ScoreDialog
          match={match}
          matchNumber={matchNumber}
          roundTitle={label.title}
          open={editing}
          onOpenChange={setEditing}
        />
      )}
    </div>
  );
}
