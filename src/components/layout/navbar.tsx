"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  Home,
  LogIn,
  LogOut,
  Medal,
  Menu,
  PlusCircle,
  Trophy,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandLogo } from "@/components/layout/brand-logo";
import { PlayerSearch } from "@/components/shared/player-search";
import { RoleBadge } from "@/components/shared/role-badge";
import { canOrganize, getUserRole } from "@/lib/roles";
import { formatPlayerDisplayName } from "@/lib/team-names";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Home;
};

const PRIMARY_LINKS: NavItem[] = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/tournois", label: "Tournois", icon: Trophy },
  { href: "/equipes", label: "Équipes", icon: Users },
  { href: "/points", label: "Points Major", icon: Medal },
  { href: "/statistiques", label: "Statistiques", icon: BarChart3 },
];

const PERSONAL_LINKS: NavItem[] = [
  { href: "/mes-tournois", label: "Mes tournois", icon: CalendarDays },
  { href: "/profil", label: "Mon profil", icon: User },
];

const ORGANIZER_LINKS: NavItem[] = [
  { href: "/organiser/nouveau", label: "Nouveau tournoi", icon: PlusCircle },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [activePath, setActivePath] = useState("");
  const { data: session, isPending } = authClient.useSession();
  const role = getUserRole(session?.user);
  const rawName = session?.user.displayUsername ?? session?.user.name ?? "";
  const displayName = formatPlayerDisplayName(rawName, session?.user.teamTag);

  async function signOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  function renderLink(item: NavItem) {
    const active = isActive(activePath, item.href);
    const Icon = item.icon;
    return (
      <DropdownMenuItem key={item.href} asChild>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "gap-2.5 px-2.5 py-2",
            active && "bg-orange-500/10 text-orange-300 focus:bg-orange-500/15 focus:text-orange-300",
          )}
        >
          <Icon className={cn("h-4 w-4", active ? "text-orange-400" : "text-muted-foreground")} />
          <span className="flex-1 font-medium">{item.label}</span>
          {active && <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />}
        </Link>
      </DropdownMenuItem>
    );
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-4">
        <Link href="/" aria-label="NUNSMADA — Accueil" className="flex shrink-0 items-center">
          <BrandLogo size="md" priority />
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PlayerSearch />

          <DropdownMenu
            open={navOpen}
            onOpenChange={(next) => {
              setNavOpen(next);
              if (next) setActivePath(window.location.pathname);
            }}
          >
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                aria-label="Navigation"
                className="h-9 gap-1.5 px-2.5 sm:px-3"
              >
                <Menu className="h-4 w-4" />
                <span className="hidden sm:inline">Menu</span>
                <ChevronDown className="hidden h-3.5 w-3.5 opacity-60 sm:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="max-h-[calc(100vh-5rem)] w-[min(17rem,calc(100vw-1.5rem))] overflow-y-auto"
            >
              <DropdownMenuLabel>Navigation</DropdownMenuLabel>
              <DropdownMenuGroup>{PRIMARY_LINKS.map(renderLink)}</DropdownMenuGroup>

              {session && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Mon espace</DropdownMenuLabel>
                  <DropdownMenuGroup>{PERSONAL_LINKS.map(renderLink)}</DropdownMenuGroup>
                </>
              )}

              {canOrganize(role) && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Organisation</DropdownMenuLabel>
                  <DropdownMenuGroup>{ORGANIZER_LINKS.map(renderLink)}</DropdownMenuGroup>
                </>
              )}

              {!session && !isPending && (
                <>
                  <DropdownMenuSeparator className="sm:hidden" />
                  <DropdownMenuGroup className="sm:hidden">
                    <DropdownMenuItem asChild>
                      <Link href="/connexion">
                        <LogIn className="text-muted-foreground" />
                        <span className="font-medium">Se connecter</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/inscription">
                        <UserPlus className="text-muted-foreground" />
                        <span className="font-medium">Créer un compte</span>
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {isPending ? (
            <span className="px-1 text-xs text-muted-foreground">...</span>
          ) : session ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Mon compte"
                  className="h-9 gap-2 px-1.5 sm:px-2"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-orange-500 to-violet-600 text-xs font-bold text-white">
                    {rawName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[9rem] truncate text-xs font-medium md:inline">
                    {displayName}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 opacity-60 md:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[min(16rem,calc(100vw-1.5rem))]"
              >
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm font-semibold">{displayName}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <RoleBadge role={role} />
                    {session.user.username && (
                      <span className="truncate text-xs text-muted-foreground">
                        @{session.user.username}
                      </span>
                    )}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profil">
                    <User className="text-muted-foreground" />
                    <span>Mon profil</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onSelect={signOut}>
                  <LogOut />
                  <span>Déconnexion</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden h-9 sm:inline-flex">
                <Link href="/connexion">Se connecter</Link>
              </Button>
              <Button asChild size="sm" className="hidden h-9 sm:inline-flex">
                <Link href="/inscription">Rejoindre</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
