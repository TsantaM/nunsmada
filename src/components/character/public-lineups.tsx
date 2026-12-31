import { Swords } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CharacterPortrait } from "@/components/character/character-portrait";
import type { CharacterLineup } from "@/lib/queries/characters";

/** Équipes de personnages rendues publiques par le joueur : nom + portraits uniquement. */
export function PublicLineups({ lineups }: { lineups: CharacterLineup[] }) {
  if (lineups.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Swords className="h-4 w-4 text-orange-400" />
          Équipes de personnages
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {lineups.map((lineup) => (
          <div key={lineup.id} className="rounded-lg border border-border/70 bg-muted/20 p-3">
            <p className="text-sm font-semibold">{lineup.name}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {lineup.characters.map((character) => (
                <div key={character.id} title={character.name}>
                  <CharacterPortrait character={character} size="md" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
