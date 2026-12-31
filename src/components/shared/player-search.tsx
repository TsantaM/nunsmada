"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { RoleBadge } from "@/components/shared/role-badge";
import { searchUsersAction, type UserSearchResult } from "@/lib/actions/search";

export function PlayerSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  function openSearch() {
    setLoading(true);
    setOpen(true);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setLoading(true);
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(() => {
      searchUsersAction(query)
        .then((rows) => {
          if (!active) return;
          setResults(rows);
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={openSearch}
        className="hidden h-9 gap-2 px-2.5 text-muted-foreground md:inline-flex"
        aria-label="Rechercher un joueur"
      >
        <Search className="h-4 w-4" />
        <span className="text-xs">Rechercher</span>
        <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
          ⌘K
        </kbd>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={openSearch}
        className="md:hidden"
        aria-label="Rechercher un joueur"
      >
        <Search className="h-4 w-4" />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setLoading(true);
        }}
        title="Rechercher un joueur"
        description="Trouve un membre de la communauté et ouvre son profil."
        className="max-w-xl"
        shouldFilter={false}
      >
        <CommandInput
          placeholder="Rechercher par pseudo..."
          value={query}
          onValueChange={(next) => {
            setQuery(next);
            setLoading(true);
          }}
        />
        <CommandList>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Recherche...
            </div>
          ) : (
            <>
              <CommandEmpty>Aucun joueur trouvé.</CommandEmpty>
              <CommandGroup heading={query ? "Résultats" : "Membres de la communauté"}>
                {results.map((result) => (
                  <CommandItem
                    key={result.username}
                    value={`${result.displayName} ${result.username}`}
                    onSelect={() => {
                      setOpen(false);
                      setQuery("");
                      router.push(`/joueurs/${result.username}`);
                    }}
                    className="gap-3 py-2.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500/80 to-violet-600/80 text-sm font-bold text-white">
                      {result.pseudo.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{result.displayName}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        @{result.username}
                      </span>
                    </div>
                    <RoleBadge role={result.role} />
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
        <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5" /> Clique ou Entrée pour ouvrir le profil
          </span>
          <span>Échap pour fermer</span>
        </div>
      </CommandDialog>
    </>
  );
}
