# NUNSMADA

Plateforme communautaire de tournois e-sport pour **Naruto x Boruto: Ultimate Ninja Storm Connections** à Madagascar.

## Stack

- pnpm + Next.js 16 (App Router) + TypeScript
- Tailwind CSS v4 + composants shadcn/ui (thème sombre gaming)
- React Hook Form + Zod
- BetterAuth (pseudo + mot de passe, OAuth Discord/Google prévu)
- Drizzle ORM + SQLite local (`better-sqlite3`), prêt pour PostgreSQL

## Navigation & responsive

- Header compact sur tous les écrans : logo, recherche de joueurs (`⌘K`), **menu déroulant « Menu »** (Radix `DropdownMenu`, `src/components/ui/dropdown-menu.tsx`) regroupant les liens de l'application avec surlignage de la page active, et un menu « Mon compte » (profil, déconnexion) pour les utilisateurs connectés
- Déconnecté, « Se connecter » et « Rejoindre » restent visibles directement dans la navbar dès `sm` (PC) ; ils ne sont ajoutés au menu déroulant que sur petit écran, quand la place manque, sans doublon

## Démarrage

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

Ouvre http://localhost:3000, crée un compte avec pseudo + mot de passe + plateforme, puis consulte `/profil` et `/tournois`.

## Variables d'environnement

Copie `.env.example` vers `.env.local` :

- `BETTER_AUTH_URL` : URL publique de l'app (défaut `http://localhost:3000`)
- `BETTER_AUTH_SECRET` : clé secrète longue et aléatoire
- `BETTER_AUTH_TRUSTED_ORIGINS` : origines autorisées (optionnel en dev)
- `DATABASE_URL` : `file:./data/nunsmada.db` en local
- `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` / `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` : OAuth (Phase 4)

## Scripts base de données

- `pnpm db:generate` : génère une migration SQL depuis `src/db/schema/*.ts`
- `pnpm db:migrate` : applique les migrations
- `pnpm db:studio` : ouvre Drizzle Studio
- `pnpm dlx shadcn@latest add <composant>` : génère les composants shadcn/ui (`components.json` présent ; `esbuild: true` dans `pnpm-workspace.yaml` pour éviter `ERR_PNPM_IGNORED_BUILDS`)
- `pnpm db:seed:users` : crée / réinitialise les comptes de test (idempotent) :
  - Administrateur unique (`role=admin`, mot de passe `nunsmada12345`) : `nunsmada`
  - Organisateurs (`role=organizer`, mot de passe `test12345`) : Starteo (`starteo`), Osea Gaming (`oseagaming`), TGS (`tgs`)
  - Joueurs (`role=player`, mot de passe `test12345`) : Kazami, Kirua, Nanadaime, King, Shiro, Bot, Plasma, Crazy
  - La connexion accepte le pseudo affiché (ex. `Osea Gaming`) ou le pseudo normalisé (ex. `oseagaming`)

## Phase 1 livrée

- Inscription par pseudo + mot de passe + plateforme (email interne masqué généré automatiquement)
- Connexion / déconnexion, session persistante
- Profil joueur avec édition du pseudo et de la plateforme
- Profil public `/joueurs/[pseudo]`
- Thème sombre gaming, navbar, pages d'accueil / connexion / inscription

## Phase 2 livrée

- Tables `tournaments` et `tournament_participants` (migration `0001`)
- Création / édition / annulation / suppression de tournois par les organisateurs (voir Phase 4)
- Format Single/Double Elimination, 2–64 participants, restriction de plateforme, date de clôture
- Manches configurables en deux phases : phase normale (défaut `BO3 · Ft2`) et finales (défaut `BO5 · Ft3 / Ft5`, appliqué à la Winners Final, la Losers Final et la Grande Finale)
- Inscription et désinscription en un clic (transactionnelle : capacité, doublons, plateforme, verrouillage après génération du bracket)
- Pages `/tournois`, `/tournois/[slug]`, `/organiser/nouveau`, `/organiser/[slug]`, `/mes-tournois`
- Statistiques d'inscriptions et historique sur `/joueurs/[pseudo]`

## Phase 3 livrée

- Table `matches` (migrations `0002`–`0005`), colonnes `finals_best_of` et `unlimited_participants` sur `tournaments`
- Génération automatique des brackets Single et Double Elimination (seeding standard, gestion des BYE, IDs namespaceés par tournoi)
- Double Elimination : deux brackets distincts **Winner** et **Loser** empilés, aboutissant à la **Grande Finale** ; propagation automatique des gagnants et perdants, désignation du champion et clôture du tournoi
- **Reset de la Grande Finale** (toujours actif en Double Elimination) : Set 1 en `BO5 · Ft3`, le joueur du Winner n'a qu'un set à gagner, celui du Loser doit gagner deux sets (3-2 puis 3-1) ; le Set 2 (et sa saisie de scores) n'apparaît que si le Loser remporte le Set 1
- **Sans limite de participants** : option à la création/édition qui retire la capacité maximale d'inscrits
- **Shuffle / Start** dans l'espace organisateur : `Shuffle` mélange aléatoirement le placement des joueurs, `Start` génère le bracket et verrouille les inscriptions, le shuffle, les réglages et les actions de gestion
- Numérotation globale des matchs (`Match 1`, `Match 2`, …) dans l'ordre Winner puis Loser (compteur continu) puis Finales ; les cases non encore attribuées affichent `Vainqueur N` ou `Perdant N` au lieu de « À déterminer »
- Interface de bracket épurée façon Challonge (cartes plates compactes, titre de round et label Ft une fois par colonne, surlignage discret du gagnant), déplaçable au clic maintenu ou au doigt, zoomable de 40 % à 300 % par pincement à deux doigts (tactile PC/mobile), pincement trackpad / Ctrl+molette ou boutons, sans zoom de la page ni barre de défilement
- Modale shadcn/ui (`Dialog`) de saisie du score pour l'organisateur (champs larges, champ vide = 0 manche, fermeture par Échap / clic extérieur / bouton Annuler)
- Classement final disponible dès la fin du tournoi : bouton « Classement final » (modale shadcn/ui) sur le bracket et section « Classement final » (tableau shadcn/ui) sur `/tournois/[slug]`, avec rang, parcours (Champion, Finaliste, tour d'élimination) et bilan V–D
- Composants shadcn/ui (`Button`, `Card`, `Badge`, `Dialog`, `Table`, `Alert`, `Input`, `Select`, `Form`) réutilisés dans toute l'interface
- Saisie des scores par l'organisateur (`/tournois/[slug]/bracket`) avec validation Ft2/Ft3 : le bouton d'édition disparaît dès que le score n'est plus modifiable (tournoi clos ou match suivant / reset déjà joué)
- Statistiques réelles sur `/joueurs/[pseudo]` : matchs joués, victoires et taux de victoire calculés depuis `matches` (BYE exclus)

## Phase 4 livrée (rôles & profils)

- Trois rôles (`player`, `organizer`, `admin`) stockés sur `user.role`, avec badge de rôle (`RoleBadge`) et helpers centralisés dans `src/lib/roles.ts`
- Compte administrateur unique `nunsmada` (`nunsmada12345`), traité comme un profil organisateur ; les permissions de modération admin sont à définir
- **Joueurs** : peuvent uniquement s'inscrire aux tournois ; création d'événements bloquée dans l'UI et les Server Actions (ouverture future sous conditions), profil avec plateforme et statistiques (matchs, victoires, taux de victoire, historique)
- **Organisateurs / administrateurs** : peuvent créer et gérer des tournois, ne peuvent pas s'inscrire et n'ont pas de statistiques de joueur ; profil adapté (« Tournois organisés », pas de sélecteur de plateforme)
- Profils publics `/joueurs/[pseudo]` adaptés au rôle : stats + historique d'inscriptions pour les joueurs, liste des tournois organisés pour les organisateurs/admin
- **Mot de passe** : formulaire dédié sur `/profil` (`changePasswordAction` via BetterAuth `changePassword`, vérification du mot de passe actuel et confirmation), champs conservés en cas d'erreur et réinitialisés en cas de succès
- **Recherche de membres** : palette de recherche instantanée façon command palette (`⌘K` / `Ctrl+K` ou bouton « Rechercher » dans la navbar), filtrage côté serveur via `searchUsersAction` (Zod, `LIKE` sur pseudo affiché / normalisé), navigation directe vers `/joueurs/[pseudo]` avec badge de rôle
- **Inscription en masse par liste de pseudos** (création et espace organisateur) : colle une liste (une ligne par pseudo, virgules/point-virgules acceptées), aperçu en direct « compte / invité / organisateur ignoré », puis inscription transactionnelle des comptes existants (sur leur profil) et des pseudos inconnus comme **participants invités** (`userId = null`, `guestName`) ; les invités jouent normalement le bracket, les scores et le classement final sans bloquer la création future d'un compte, et n'ont ni profil ni statistiques
- **Tournois personnalisés (admin `nunsmada` uniquement)** : à la création, activer « Tournoi personnalisé » pour modéliser directement les cases du premier tour (paires ou BYE) avant génération ; possibilité de générer et démarrer immédiatement ou d'ajuster le placement plus tard dans l'espace organisateur (`saveCustomBracketSlotsAction`), puis `Start` propage automatiquement les tours suivants, Winner/Loser, la Grande Finale avec reset et le classement ; le `Shuffle` est désactivé sur ces tournois
- Migration `0006_sweet_inertia.sql` : `tournament_participants.user_id` nullable + `guest_name`, clés de joueurs nullable dans `matches` (`guest:<participantId>` pour un invité), `custom_bracket` et `custom_bracket_slots` sur `tournaments`

## Phase 5 livrée (points & Majors)

- **Fichier à modifier pour le barème et les bonus : [`src/lib/points.ts`](src/lib/points.ts)** — départ `4` points (tous en Winner), Winner victoire `+2` / défaite `-2`, Loser victoire `+1` / défaite `-1`, bonus de classement final `1er +4`, `2e +3`, `3e +1` (`PLACEMENT_BONUSES`, modifiable librement)
- **Conditions de promotion isolées dans [`src/lib/major-eligibility.ts`](src/lib/major-eligibility.ts)** : seul l'administrateur `nunsmada`, tournoi **Double Elimination (Winner + Loser)** et non annulé ; les Single Elimination ne peuvent pas être promus. Badge « Major · Points officiels »
- **Promotion toujours possible** : `nunsmada` peut labelliser un tournoi éligible à tout moment — à la création, dans les paramètres avant démarrage, ou via « Déclarer Major » sur les cartes, la fiche publique, l'espace organisateur et la vue du bracket (y compris pour les tournois d'autres organisateurs, **en cours ou déjà terminés**). Un tournoi terminé promu après coup voit ses points calculés rétroactivement et ajoutés immédiatement ; une fois comptés, le label ne peut plus être retiré
- **Comptage à la fin du Major** : déclenché automatiquement et une seule fois lors de la clôture du tournoi (transaction `finalizeMajorPointsInTx` dans `src/lib/major-points.ts`), à partir du classement final et des matchs joués (BYE et Grande Finale sans points de match — seul le bonus de rang final s'applique ; à ajuster dans `src/lib/major-points.ts` si la Grande Finale doit aussi rapporter des points de match) ; colonne « Points Major » ajoutée au classement final pour les Majors ; seuls les comptes enregistrés cumulent des points (les invités n'ont pas de profil)
- **Cumul annuel et historique** : `player_yearly_points` stocke un total par `(joueur, année civile)` qui s'additionne à chaque Major terminé ; au 1er janvier une nouvelle saison démarre à 0 tandis que **toutes les saisons précédentes restent consultables** ; `major_point_awards` conserve le détail (rang, points de matchs, bonus, total) de chaque Major
- **Pages** : `/points` (barème + classement complet filtrable par saison, barre de recherche par pseudo et bouton « Ma position » pour le joueur connecté), profil joueur `/joueurs/[pseudo]` (carte « Points Major », totaux par saison et détail des Majors), navbar et footer
- **Aperçu du classement sur l'accueil** : dès qu'il existe des joueurs, la page `/` affiche le Top 8 courant de la saison (`src/components/shared/leaderboard-preview.tsx`) en deux colonnes sur PC et une seule sur mobile, avec lien vers le classement complet
- **Aperçu du bracket en lecture seule** : sur la fiche d'inscription `/tournois/[slug]` et dans la section Bracket de l'espace organisateur, `BracketView` est réutilisé avec `readOnly` (aucune saisie de score ni modification) via [`src/lib/bracket-preview.ts`](src/lib/bracket-preview.ts) : l'état du placement est visible dès le Shuffle (ou le placement personnalisé), et le bracket réel s'affiche en lecture seule après le Start
- Migration `0007_points_majors.sql` : `is_major` et `major_points_finalized_at` sur `tournaments`, tables `player_yearly_points` et `major_point_awards`

## Phase 6 livrée (teambuilding)

- **Équipes** : un joueur sans équipe peut créer une équipe (nom complet + diminutif, ex. `Indomitus` / `ID`) sur `/equipes` ; les membres peuvent ajouter d'autres comptes joueurs qui ne sont pas encore en équipe, et tout membre peut quitter l'équipe à tout moment. L'équipe continue d'exister tant qu'elle a au moins un membre et est supprimée quand le dernier part
- **Affichage unifié « Diminutif | Pseudo »** (`src/lib/team-names.ts`) : `ID | Kazami`, `NJ | Shiro`, sur le profil `/profil` et `/joueurs/[pseudo]`, les brackets (matchs, champion, classement final, aperçus), les inscrits, le Top 8 de l'accueil, `/points`, la recherche `⌘K` et la navbar. `user.displayUsername` reste le pseudo brut (connexion et URLs inchangés)
- **Saisie tolérante aux préfixes** : `src/lib/player-names.ts` retire le préfixe `TAG |` avant normalisation, donc « `ID | Kazami` » résout le compte `Kazami` à l'inscription par liste, dans la création de tournois et les cases de bracket personnalisées (jamais d'invité dupliqué). La recherche `⌘K` accepte aussi le tag seul pour remonter les membres
- Pages `/equipes` et `/equipes/[slug]`, Server Actions Zod dans `src/lib/actions/teams.ts`, requêtes dans `src/lib/queries/teams.ts`
- Migration `0008_material_blink.sql` : table `teams` + colonnes `team_id` / `team_tag` sur `user` (exposées dans la session BetterAuth)

## Phase 7 livrée (sélecteur de personnages & fiche joueur)

- **Catalogue complet** (`src/lib/characters.ts`) : les **161 personnages** de `persos.md` (Roster Principal + DLC Season Pass 1 & Mise à jour gratuite), avec identifiant stable, base, variante, catégorie et URL de portrait `/api/characters/<id>/image`
- **Sélecteur réutilisable** (`src/components/character/character-selector.tsx`) : recherche souple (`characterMatchesQuery` dans `src/lib/characters.ts`) sur le nom, la base, la variante, la catégorie, la note et le champ `keywords?: string[]` de chaque personnage — accents, casse, apostrophes, ponctuation et **ordre des mots ignorés** : un mot-clé `["Sasuke Kirin"]` se retrouve avec `sasuke kirin`, `kirin sasuke`, `kirin`, `sasuke ki…`. Les versions Jeune portent les variantes `pts` dans les deux ordres ; tu peux ajouter n'importe quel surnom local (ex. `["Kjouf"]`) directement dans `keywords` sans doubler les ordres. Filtres par groupe/catégorie, emplacements ordonnés (réorganisation par flèches, retrait), validation `min`/`max` et sélection sans doublon ; la recherche du tableau d'usage `/statistiques` utilise la même fonction
- **Portraits prêts pour les images** (`src/components/character/character-portrait.tsx`, `src/app/api/characters/[id]/image/route.ts`) : dépose les portraits dans `public/characters/<id>.png` (ou `.webp` / `.jpg`) ; la route sert automatiquement le fichier s'il existe, sinon un placeholder SVG avec initiales (aucun 404)
- **Mains** : sur `/profil`, 3 boutons (`MAIN`, `SECONDAIRE`, `POCKET`, façon fiche Smash Bros) ouvrent chacun une **modal** contenant le sélecteur de personnages (recherche + filtres, personnages déjà pris dans un autre rang désactivés) ; un clic sur un personnage **enregistre automatiquement** le choix via `saveMainsAction` et ferme la modal (aucun bouton « Enregistrer »). La sélection est affichée sur la fiche publique `/joueurs/[pseudo]`
- **Équipes de personnages** : plusieurs compositions nommées, **2 à 3 personnages chacune** (jusqu'à 10), création / modification / suppression via `src/lib/actions/characters.ts` ; chaque composition peut être rendue publique ou masquée via `toggleLineupVisibilityAction` (par défaut masquée) ; seules les compositions publiques apparaissent sur `/joueurs/[pseudo]`, avec les mains dans l'en-tête (`src/components/character/public-lineups.tsx`)
- Validation Zod dans `src/lib/validations/characters.ts`, requêtes dans `src/lib/queries/characters.ts`, migrations `0009_strange_medusa.sql` (tables `player_mains` et `character_lineups`) et `0010_lush_wendigo.sql` (`is_public` sur `character_lineups`)

## Phase 8 livrée (équipes de personnages par match dans le bracket)

- **Saisie dans le formulaire de score** (`src/components/tournoi/score-form.tsx`, `match-team-picker.tsx`) : pour chaque joueur, on ajoute une équipe (1 à 3 personnages choisis dans le catalogue complet via une modal `CharacterSelector`), puis un bouton « Ajouter une équipe » reste disponible tant que le score autorise une équipe supplémentaire
- **Changement de team à chaque défaite** (`src/lib/match-teams.ts`) : chaque joueur démarre avec **1 équipe**, puis peut changer de team **à chaque fois qu'il perd une manche suivie d'une manche jouée** → `1 + défaites suivies`, borné par les manches jouées et par la limite du format. Exemple à `2-1` en Ft2 (BO3) : **2 équipes pour le gagnant** (gagne E1, perd E2, gagne E3 avec une nouvelle team) et **3 pour le perdant** ; à `2-0`, 1 pour le gagnant et 2 pour le perdant. Revenir à une équipe déjà utilisée est autorisé. Changer le score ajuste automatiquement les plafonds et retire les équipes surnuméraires ; la validation serveur (`submitScoreAction`) applique la même règle
- **Affichage dans le bracket** (`src/components/tournoi/bracket-match-card.tsx`, `match-details-dialog.tsx`) : le bracket reste épuré (aucun bouton supplémentaire sur la carte) ; cliquer sur un combat ouvre une modal « Détails du combat » avec le format, le statut, le vainqueur, le score et les équipes de personnages utilisées par joueur (portraits + noms, E1, E2…). Le drag-to-pan du canvas reste prioritaire sur le clic.
- Table `match_character_teams` (migration `0011_stale_firebrand.sql`), lecture dans `src/lib/queries/brackets.ts` (`BracketMatch.characterTeams`)

## Phase 9 livrée (statistiques d'usage des personnages)

- **Page `/statistiques`** (`src/app/statistiques/page.tsx`, `src/components/stats/character-usage-board.tsx`), accessible depuis le menu « Statistiques » : bannière « Usage Stats » à deux colonnes façon graphique Pokémon (rang `#1`…`#10`, portrait, nom, barre proportionnelle et pourcentage), bandeau de totaux, puis classement complet recherchable et modal de détail par personnage (usage, équipes, victoires, combats, tournois, joueurs)
- **Co-occurrence dans la modal** : section « Personnages joués avec lui » listant les partenaires d'équipe avec le pourcentage des équipes du personnage consulté où ils apparaissent (ex. Neji → Asura 75,00 %) ; cliquer sur un partenaire remplace le contenu de la modal par celui du partenaire, avec un bouton « Retour » pour revenir au personnage précédent
- **Périodes** : sélecteur `?periode=all|30d|90d|AAAA|AAAA-MM` (`usage-period-select.tsx`) construit à partir des dates réelles d'enregistrement des équipes (périodes rapides, années et mois disponibles)
- **Calcul** (`src/lib/queries/character-usage.ts`) : agrégation de `match_character_teams` joints aux `matches` terminés et aux `tournaments` non annulés ; le % d'usage = part des équipes enregistrées sur la période contenant le personnage (1 équipe = 1 joueur dans 1 match, 1 à 3 personnages), avec win rate et counts associés

## Sécurité & changement de pseudo (MVP)

- **Changement de pseudo** sur `/profil` (`ProfileForm` + `updateProfileAction` dans `src/lib/actions/profile.ts`) : passe par `auth.api.updateUser` pour synchroniser `username`, `displayUsername`, `name`, la session courante et l'email interne `${username}@players.nunsmada.local` (libérant l'ancien pseudo pour un futur compte). Validation Zod stricte (`displayUsernameSchema` : 3–20 caractères, lettres/chiffres/`.`/`-`/`_` et espaces simples), unicité vérifiée par BetterAuth, revalidation de toutes les pages où le joueur apparaît (profil public, tournois, brackets, équipes, points, statistiques). Les données liées au compte (inscriptions, matchs, mains, équipes de personnages, palmarès) sont conservées car indexées par `user.id`. Le nouveau pseudo sert immédiatement à la connexion et à `/joueurs/<pseudo>`.
- **Durcissement BetterAuth** (`src/lib/auth.ts`) : `trustedOrigins` construit depuis `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS` et `NEXT_PUBLIC_SITE_URL`, rate limiting (connexion/inscription/changement de mot de passe/pseudo), `role`, `teamId`, `teamTag` en `input: false` (aucune élévation de rôle via `/api/auth/update-user`), `platform` validée par Zod, email client ignoré à l'inscription, `BETTER_AUTH_SECRET` obligatoire ≥ 32 caractères en production, hook `user.update.before` maintenant la cohérence `username`/`displayUsername`/email interne.
- **Sessions & actions** : `changePasswordAction` révoque les autres sessions (`revokeOtherSessions: true`) ; `searchUsersAction` exige une session (pas d'énumération anonyme) ; contrôle de session/rôle/organisateur sur toutes les Server Actions ; en-têtes `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` et `Permissions-Policy` dans `next.config.ts`.

## Identité visuelle

- `public/logo.png` : logo original fourni (1024×1024, wordmark NUNSMADA centré sur fond noir).
- `public/logo-wordmark.png` : découpe du wordmark avec fond noir rendu transparent, utilisée par le composant `BrandLogo` (`src/components/layout/brand-logo.tsx`) dans la navbar, le footer, le hero d'accueil, les formulaires de connexion/inscription, la modale d'inscription rapide, la bannière « Usage Stats » et les pages d'erreur.
- `src/app/icon.png` et `src/app/apple-icon.png` : favicon et icône iOS générés depuis le logo (détectés automatiquement par Next.js).

## À venir

- Permissions de modération de l'administrateur
- Permissions de modération de l'administrateur
- OAuth Discord / Google (liaison de comptes) et création de tournois ouverte aux joueurs sous conditions
