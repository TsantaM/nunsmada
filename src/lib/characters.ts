/**
 * Catalogue complet des personnages de Naruto x Boruto: Ultimate Ninja Storm Connections.
 * Source : persos.md (Roster Principal + DLC Season Pass 1 & Mise à jour gratuite).
 *
 * Dépose les portraits dans /public/characters/<id>.png (ou .webp/.jpg) :
 * la route /api/characters/[id]/image sert le fichier s'il existe, sinon un placeholder SVG.
 */

export const CHARACTER_GROUPS = ["Roster Principal", "DLC & Mise à jour"] as const;
export type CharacterGroup = (typeof CHARACTER_GROUPS)[number];

export type Character = {
  id: string;
  name: string;
  base: string;
  variant: string | null;
  section: string;
  group: CharacterGroup;
  image: string;
  note?: string;
  /** Mots-clés de recherche (surnoms, appellations locales, variantes…). */
  keywords?: string[];
};

export const CHARACTER_SECTIONS = [
  "Naruto Uzumaki",
  "Sasuke Uchiwa",
  "Sakura Haruno",
  "Kakashi Hatake",
  "Ino Yamanaka",
  "Shikamaru Nara",
  "Chôji Akimichi",
  "Neji Hyûga",
  "Rock Lee",
  "Tenten",
  "Gai Maito",
  "Shino Aburame",
  "Kiba Inuzuka",
  "Hinata Hyûga",
  "Ninjas de Konoha & Taka",
  "Gaara",
  "Kankurô",
  "Temari",
  "Sannin & Kabuto",
  "Akatsuki & Obito",
  "Dieux Ôtsutsuki & Fondateurs",
  "Hanabi & Kage / Chefs de village",
  "Jinchûriki & Iruka",
  "Ninjas déserteurs, Quartet du Son & Kage réincarnés",
  "Nouvelle Génération (Ère Boruto) & Kara",
  "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)"
] as const;

export const CHARACTERS: readonly Character[] = [
  { id: "naruto-uzumaki-base-shippuden", name: "Naruto Uzumaki (Base / Shippuden)", base: "Naruto Uzumaki", variant: "Base / Shippuden", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-base-shippuden/image" },
  { id: "naruto-uzumaki-ermite-rikudo", name: "Naruto Uzumaki (Ermite Rikudo)", base: "Naruto Uzumaki", variant: "Ermite Rikudo", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-ermite-rikudo/image" },
  { id: "naruto-uzumaki-lien-avec-kurama", name: "Naruto Uzumaki (Lien avec Kurama)", base: "Naruto Uzumaki", variant: "Lien avec Kurama", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-lien-avec-kurama/image" },
  { id: "naruto-uzumaki-orbe-du-demon", name: "Naruto Uzumaki (Orbe du démon)", base: "Naruto Uzumaki", variant: "Orbe du démon", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-orbe-du-demon/image" },
  { id: "naruto-uzumaki-senpo-mega-dechainement-d-orbes", name: "Naruto Uzumaki (Senpô : Méga déchaînement d’orbes)", base: "Naruto Uzumaki", variant: "Senpô : Méga déchaînement d’orbes", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-senpo-mega-dechainement-d-orbes/image" },
  { id: "naruto-uzumaki-mode-ermite", name: "Naruto Uzumaki (Mode Ermite)", base: "Naruto Uzumaki", variant: "Mode Ermite", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-mode-ermite/image" },
  { id: "naruto-uzumaki-the-last", name: "Naruto Uzumaki (The Last)", base: "Naruto Uzumaki", variant: "The Last", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-the-last/image" },
  { id: "naruto-uzumaki-jeune", name: "Naruto Uzumaki (Jeune)", base: "Naruto Uzumaki", variant: "Jeune", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-jeune/image", keywords: ["pts Naruto", "Naruto pts", "pts Naruto Uzumaki", "Naruto Uzumaki pts"] },
  { id: "naruto-uzumaki-mode-baryon", name: "Naruto Uzumaki (Mode Baryon)", base: "Naruto Uzumaki", variant: "Mode Baryon", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-mode-baryon/image" },
  { id: "naruto-uzumaki-version-boruto", name: "Naruto Uzumaki (Version Boruto)", base: "Naruto Uzumaki", variant: "Version Boruto", section: "Naruto Uzumaki", group: "Roster Principal", image: "/api/characters/naruto-uzumaki-version-boruto/image" },
  { id: "sasuke-uchiwa-base-shippuden", name: "Sasuke Uchiwa (Kirin)", base: "Sasuke Uchiwa", variant: "Base / Shippuden", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-base-shippuden/image", keywords: ["Sasuke Kirin", "kirin"] },
  { id: "sasuke-uchiwa-rinne-sharingan", name: "Sasuke Uchiwa (Rinne Sharingan)", base: "Sasuke Uchiwa", variant: "Rinne Sharingan", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-rinne-sharingan/image", keywords: ["kjouf"] },
  { id: "sasuke-uchiwa-kaleidoscope-hypnotique-eternel", name: "Sasuke Uchiwa (Kaléidoscope hypnotique éternel)", base: "Sasuke Uchiwa", variant: "Kaléidoscope hypnotique éternel", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-kaleidoscope-hypnotique-eternel/image" },
  { id: "sasuke-uchiwa-sommet-des-5-kage", name: "Sasuke Uchiwa (Sommet des 5 Kage)", base: "Sasuke Uchiwa", variant: "Sommet des 5 Kage", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-sommet-des-5-kage/image" },
  { id: "sasuke-uchiwa-taka", name: "Sasuke Uchiwa (Taka)", base: "Sasuke Uchiwa", variant: "Taka", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-taka/image" },
  { id: "sasuke-uchiwa-jeune", name: "Sasuke Uchiwa (Jeune)", base: "Sasuke Uchiwa", variant: "Jeune", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-jeune/image", keywords: ["pts Sasuke", "Sasuke pts", "pts Sasuke Uchiwa", "Sasuke Uchiwa pts"] },
  { id: "sasuke-uchiwa-the-last", name: "Sasuke Uchiwa (The Last)", base: "Sasuke Uchiwa", variant: "The Last", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-the-last/image" },
  { id: "sasuke-uchiwa-assistant-kage", name: "Sasuke Uchiwa (Assistant Kage)", base: "Sasuke Uchiwa", variant: "Assistant Kage", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-assistant-kage/image" },
  { id: "sasuke-uchiwa-version-boruto", name: "Sasuke Uchiwa (Version Boruto)", base: "Sasuke Uchiwa", variant: "Version Boruto", section: "Sasuke Uchiwa", group: "Roster Principal", image: "/api/characters/sasuke-uchiwa-version-boruto/image" },
  { id: "sakura-haruno-base-shippuden", name: "Sakura Haruno (Base / Shippuden)", base: "Sakura Haruno", variant: "Base / Shippuden", section: "Sakura Haruno", group: "Roster Principal", image: "/api/characters/sakura-haruno-base-shippuden/image" },
  { id: "sakura-haruno-jeune", name: "Sakura Haruno (Jeune)", base: "Sakura Haruno", variant: "Jeune", section: "Sakura Haruno", group: "Roster Principal", image: "/api/characters/sakura-haruno-jeune/image", keywords: ["pts Sakura", "Sakura pts", "pts Sakura Haruno", "Sakura Haruno pts"] },
  { id: "sakura-haruno-version-boruto", name: "Sakura Haruno (Version Boruto)", base: "Sakura Haruno", variant: "Version Boruto", section: "Sakura Haruno", group: "Roster Principal", image: "/api/characters/sakura-haruno-version-boruto/image" },
  { id: "kakashi-hatake-base-shippuden", name: "Kakashi Hatake (Base / Shippuden)", base: "Kakashi Hatake", variant: "Base / Shippuden", section: "Kakashi Hatake", group: "Roster Principal", image: "/api/characters/kakashi-hatake-base-shippuden/image" },
  { id: "kakashi-hatake-double-sharingan", name: "Kakashi Hatake (Double Sharingan)", base: "Kakashi Hatake", variant: "Double Sharingan", section: "Kakashi Hatake", group: "Roster Principal", image: "/api/characters/kakashi-hatake-double-sharingan/image" },
  { id: "kakashi-hatake-grande-guerre-des-ninjas", name: "Kakashi Hatake (Grande Guerre des Ninjas)", base: "Kakashi Hatake", variant: "Grande Guerre des Ninjas", section: "Kakashi Hatake", group: "Roster Principal", image: "/api/characters/kakashi-hatake-grande-guerre-des-ninjas/image" },
  { id: "kakashi-hatake-enfant", name: "Kakashi Hatake (Enfant)", base: "Kakashi Hatake", variant: "Enfant", section: "Kakashi Hatake", group: "Roster Principal", image: "/api/characters/kakashi-hatake-enfant/image" },
  { id: "ino-yamanaka-base-shippuden", name: "Ino Yamanaka (Base / Shippuden)", base: "Ino Yamanaka", variant: "Base / Shippuden", section: "Ino Yamanaka", group: "Roster Principal", image: "/api/characters/ino-yamanaka-base-shippuden/image" },
  { id: "ino-yamanaka-jeune", name: "Ino Yamanaka (Jeune)", base: "Ino Yamanaka", variant: "Jeune", section: "Ino Yamanaka", group: "Roster Principal", image: "/api/characters/ino-yamanaka-jeune/image", keywords: ["pts Ino", "Ino pts", "pts Ino Yamanaka", "Ino Yamanaka pts"] },
  { id: "ino-yamanaka-version-boruto", name: "Ino Yamanaka (Version Boruto)", base: "Ino Yamanaka", variant: "Version Boruto", section: "Ino Yamanaka", group: "Roster Principal", image: "/api/characters/ino-yamanaka-version-boruto/image" },
  { id: "shikamaru-nara-base-shippuden", name: "Shikamaru Nara (Base / Shippuden)", base: "Shikamaru Nara", variant: "Base / Shippuden", section: "Shikamaru Nara", group: "Roster Principal", image: "/api/characters/shikamaru-nara-base-shippuden/image" },
  { id: "shikamaru-nara-jeune", name: "Shikamaru Nara (Jeune)", base: "Shikamaru Nara", variant: "Jeune", section: "Shikamaru Nara", group: "Roster Principal", image: "/api/characters/shikamaru-nara-jeune/image", keywords: ["pts Shikamaru", "Shikamaru pts", "pts Shikamaru Nara", "Shikamaru Nara pts"] },
  { id: "shikamaru-nara-version-boruto", name: "Shikamaru Nara (Version Boruto)", base: "Shikamaru Nara", variant: "Version Boruto", section: "Shikamaru Nara", group: "Roster Principal", image: "/api/characters/shikamaru-nara-version-boruto/image" },
  { id: "choji-akimichi-base-shippuden", name: "Chôji Akimichi (Base / Shippuden)", base: "Chôji Akimichi", variant: "Base / Shippuden", section: "Chôji Akimichi", group: "Roster Principal", image: "/api/characters/choji-akimichi-base-shippuden/image" },
  { id: "choji-akimichi-jeune", name: "Chôji Akimichi (Jeune)", base: "Chôji Akimichi", variant: "Jeune", section: "Chôji Akimichi", group: "Roster Principal", image: "/api/characters/choji-akimichi-jeune/image", keywords: ["pts Chôji", "Chôji pts", "pts Chôji Akimichi", "Chôji Akimichi pts"] },
  { id: "choji-akimichi-version-boruto", name: "Chôji Akimichi (Version Boruto)", base: "Chôji Akimichi", variant: "Version Boruto", section: "Chôji Akimichi", group: "Roster Principal", image: "/api/characters/choji-akimichi-version-boruto/image" },
  { id: "neji-hyuga-base-shippuden", name: "Neji Hyûga (Base / Shippuden)", base: "Neji Hyûga", variant: "Base / Shippuden", section: "Neji Hyûga", group: "Roster Principal", image: "/api/characters/neji-hyuga-base-shippuden/image" },
  { id: "neji-hyuga-jeune", name: "Neji Hyûga (Jeune)", base: "Neji Hyûga", variant: "Jeune", section: "Neji Hyûga", group: "Roster Principal", image: "/api/characters/neji-hyuga-jeune/image", keywords: ["pts Neji", "Neji pts", "pts Neji Hyûga", "Neji Hyûga pts"] },
  { id: "rock-lee-base-shippuden", name: "Rock Lee (Base / Shippuden)", base: "Rock Lee", variant: "Base / Shippuden", section: "Rock Lee", group: "Roster Principal", image: "/api/characters/rock-lee-base-shippuden/image" },
  { id: "rock-lee-jeune", name: "Rock Lee (Jeune)", base: "Rock Lee", variant: "Jeune", section: "Rock Lee", group: "Roster Principal", image: "/api/characters/rock-lee-jeune/image", keywords: ["pts Rock", "Rock pts", "pts Rock Lee", "Rock Lee pts"] },
  { id: "rock-lee-version-boruto", name: "Rock Lee (Version Boruto)", base: "Rock Lee", variant: "Version Boruto", section: "Rock Lee", group: "Roster Principal", image: "/api/characters/rock-lee-version-boruto/image" },
  { id: "tenten-base-shippuden", name: "Tenten (Base / Shippuden)", base: "Tenten", variant: "Base / Shippuden", section: "Tenten", group: "Roster Principal", image: "/api/characters/tenten-base-shippuden/image" },
  { id: "tenten-jeune", name: "Tenten (Jeune)", base: "Tenten", variant: "Jeune", section: "Tenten", group: "Roster Principal", image: "/api/characters/tenten-jeune/image", keywords: ["pts Tenten", "Tenten pts"] },
  { id: "tenten-version-boruto", name: "Tenten (Version Boruto)", base: "Tenten", variant: "Version Boruto", section: "Tenten", group: "Roster Principal", image: "/api/characters/tenten-version-boruto/image" },
  { id: "gai-maito-base-shippuden", name: "Gai Maito (Base / Shippuden)", base: "Gai Maito", variant: "Base / Shippuden", section: "Gai Maito", group: "Roster Principal", image: "/api/characters/gai-maito-base-shippuden/image" },
  { id: "gai-maito-grande-guerre-des-ninjas", name: "Gai Maito (Grande Guerre des Ninjas)", base: "Gai Maito", variant: "Grande Guerre des Ninjas", section: "Gai Maito", group: "Roster Principal", image: "/api/characters/gai-maito-grande-guerre-des-ninjas/image" },
  { id: "shino-aburame-base-shippuden", name: "Shino Aburame (Base / Shippuden)", base: "Shino Aburame", variant: "Base / Shippuden", section: "Shino Aburame", group: "Roster Principal", image: "/api/characters/shino-aburame-base-shippuden/image" },
  { id: "shino-aburame-jeune", name: "Shino Aburame (Jeune)", base: "Shino Aburame", variant: "Jeune", section: "Shino Aburame", group: "Roster Principal", image: "/api/characters/shino-aburame-jeune/image", keywords: ["pts Shino", "Shino pts", "pts Shino Aburame", "Shino Aburame pts"] },
  { id: "shino-aburame-version-boruto", name: "Shino Aburame (Version Boruto)", base: "Shino Aburame", variant: "Version Boruto", section: "Shino Aburame", group: "Roster Principal", image: "/api/characters/shino-aburame-version-boruto/image" },
  { id: "kiba-inuzuka-base-shippuden", name: "Kiba Inuzuka (Base / Shippuden)", base: "Kiba Inuzuka", variant: "Base / Shippuden", section: "Kiba Inuzuka", group: "Roster Principal", image: "/api/characters/kiba-inuzuka-base-shippuden/image" },
  { id: "kiba-inuzuka-jeune", name: "Kiba Inuzuka (Jeune)", base: "Kiba Inuzuka", variant: "Jeune", section: "Kiba Inuzuka", group: "Roster Principal", image: "/api/characters/kiba-inuzuka-jeune/image", keywords: ["pts Kiba", "Kiba pts", "pts Kiba Inuzuka", "Kiba Inuzuka pts"] },
  { id: "kiba-inuzuka-version-boruto", name: "Kiba Inuzuka (Version Boruto)", base: "Kiba Inuzuka", variant: "Version Boruto", section: "Kiba Inuzuka", group: "Roster Principal", image: "/api/characters/kiba-inuzuka-version-boruto/image" },
  { id: "hinata-hyuga-base-shippuden", name: "Hinata Hyûga (Base / Shippuden)", base: "Hinata Hyûga", variant: "Base / Shippuden", section: "Hinata Hyûga", group: "Roster Principal", image: "/api/characters/hinata-hyuga-base-shippuden/image" },
  { id: "hinata-hyuga-jeune", name: "Hinata Hyûga (Jeune)", base: "Hinata Hyûga", variant: "Jeune", section: "Hinata Hyûga", group: "Roster Principal", image: "/api/characters/hinata-hyuga-jeune/image", keywords: ["pts Hinata", "Hinata pts", "pts Hinata Hyûga", "Hinata Hyûga pts"] },
  { id: "hinata-hyuga-version-boruto", name: "Hinata Hyûga (Version Boruto)", base: "Hinata Hyûga", variant: "Version Boruto", section: "Hinata Hyûga", group: "Roster Principal", image: "/api/characters/hinata-hyuga-version-boruto/image" },
  { id: "yamato", name: "Yamato", base: "Yamato", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/yamato/image" },
  { id: "konohamaru-sarutobi", name: "Konohamaru Sarutobi", base: "Konohamaru Sarutobi", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/konohamaru-sarutobi/image" },
  { id: "asuma-sarutobi", name: "Asuma Sarutobi", base: "Asuma Sarutobi", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/asuma-sarutobi/image" },
  { id: "sai", name: "Sai", base: "Sai", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/sai/image" },
  { id: "jugo", name: "Jûgo", base: "Jûgo", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/jugo/image" },
  { id: "karin", name: "Karin", base: "Karin", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/karin/image" },
  { id: "suigetsu-hozuki", name: "Suigetsu Hôzuki", base: "Suigetsu Hôzuki", variant: null, section: "Ninjas de Konoha & Taka", group: "Roster Principal", image: "/api/characters/suigetsu-hozuki/image" },
  { id: "gaara-base-shippuden", name: "Gaara (Base / Shippuden)", base: "Gaara", variant: "Base / Shippuden", section: "Gaara", group: "Roster Principal", image: "/api/characters/gaara-base-shippuden/image" },
  { id: "gaara-grande-guerre-des-ninjas", name: "Gaara (Grande Guerre des Ninjas)", base: "Gaara", variant: "Grande Guerre des Ninjas", section: "Gaara", group: "Roster Principal", image: "/api/characters/gaara-grande-guerre-des-ninjas/image" },
  { id: "gaara-sommet-des-5-kage", name: "Gaara (Sommet des 5 Kage)", base: "Gaara", variant: "Sommet des 5 Kage", section: "Gaara", group: "Roster Principal", image: "/api/characters/gaara-sommet-des-5-kage/image" },
  { id: "gaara-jeune", name: "Gaara (Jeune)", base: "Gaara", variant: "Jeune", section: "Gaara", group: "Roster Principal", image: "/api/characters/gaara-jeune/image", keywords: ["pts Gaara", "Gaara pts"] },
  { id: "gaara-version-boruto", name: "Gaara (Version Boruto)", base: "Gaara", variant: "Version Boruto", section: "Gaara", group: "Roster Principal", image: "/api/characters/gaara-version-boruto/image" },
  { id: "kankuro-base-shippuden", name: "Kankurô (Base / Shippuden)", base: "Kankurô", variant: "Base / Shippuden", section: "Kankurô", group: "Roster Principal", image: "/api/characters/kankuro-base-shippuden/image" },
  { id: "kankuro-jeune", name: "Kankurô (Jeune)", base: "Kankurô", variant: "Jeune", section: "Kankurô", group: "Roster Principal", image: "/api/characters/kankuro-jeune/image", keywords: ["pts Kankurô", "Kankurô pts"] },
  { id: "kankuro-version-boruto", name: "Kankurô (Version Boruto)", base: "Kankurô", variant: "Version Boruto", section: "Kankurô", group: "Roster Principal", image: "/api/characters/kankuro-version-boruto/image" },
  { id: "temari-base-shippuden", name: "Temari (Base / Shippuden)", base: "Temari", variant: "Base / Shippuden", section: "Temari", group: "Roster Principal", image: "/api/characters/temari-base-shippuden/image" },
  { id: "temari-jeune", name: "Temari (Jeune)", base: "Temari", variant: "Jeune", section: "Temari", group: "Roster Principal", image: "/api/characters/temari-jeune/image", keywords: ["pts Temari", "Temari pts"] },
  { id: "temari-version-boruto", name: "Temari (Version Boruto)", base: "Temari", variant: "Version Boruto", section: "Temari", group: "Roster Principal", image: "/api/characters/temari-version-boruto/image" },
  { id: "jiraya", name: "Jiraya", base: "Jiraya", variant: null, section: "Sannin & Kabuto", group: "Roster Principal", image: "/api/characters/jiraya/image" },
  { id: "orochimaru", name: "Orochimaru", base: "Orochimaru", variant: null, section: "Sannin & Kabuto", group: "Roster Principal", image: "/api/characters/orochimaru/image" },
  { id: "tsunade", name: "Tsunade", base: "Tsunade", variant: null, section: "Sannin & Kabuto", group: "Roster Principal", image: "/api/characters/tsunade/image" },
  { id: "kabuto-yakushi-base", name: "Kabuto Yakushi (Base)", base: "Kabuto Yakushi", variant: "Base", section: "Sannin & Kabuto", group: "Roster Principal", image: "/api/characters/kabuto-yakushi-base/image" },
  { id: "kabuto-yakushi-cape-de-serpent", name: "Kabuto Yakushi (Cape de serpent)", base: "Kabuto Yakushi", variant: "Cape de serpent", section: "Sannin & Kabuto", group: "Roster Principal", image: "/api/characters/kabuto-yakushi-cape-de-serpent/image" },
  { id: "kabuto-yakushi-mode-ermite", name: "Kabuto Yakushi (Mode Ermite)", base: "Kabuto Yakushi", variant: "Mode Ermite", section: "Sannin & Kabuto", group: "Roster Principal", image: "/api/characters/kabuto-yakushi-mode-ermite/image" },
  { id: "itachi-uchiwa-base-reincarne", name: "Itachi Uchiwa (Base / Réincarné)", base: "Itachi Uchiwa", variant: "Base / Réincarné", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/itachi-uchiwa-base-reincarne/image" },
  { id: "kisame-hoshigaki", name: "Kisame Hoshigaki", base: "Kisame Hoshigaki", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/kisame-hoshigaki/image" },
  { id: "sasori", name: "Sasori", base: "Sasori", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/sasori/image" },
  { id: "deidara", name: "Deidara", base: "Deidara", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/deidara/image" },
  { id: "pain", name: "Pain", base: "Pain", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/pain/image" },
  { id: "konan", name: "Konan", base: "Konan", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/konan/image" },
  { id: "hidan", name: "Hidan", base: "Hidan", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/hidan/image" },
  { id: "kakuzu", name: "Kakuzu", base: "Kakuzu", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/kakuzu/image" },
  { id: "tobi-base", name: "Tobi (Base)", base: "Tobi", variant: "Base", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/tobi-base/image" },
  { id: "tobi-grande-guerre-des-ninjas", name: "Tobi (Grande Guerre des Ninjas)", base: "Tobi", variant: "Grande Guerre des Ninjas", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/tobi-grande-guerre-des-ninjas/image" },
  { id: "homme-masque", name: "Homme masqué", base: "Homme masqué", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/homme-masque/image" },
  { id: "obito-uchiwa-base", name: "Obito Uchiwa (Base)", base: "Obito Uchiwa", variant: "Base", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/obito-uchiwa-base/image" },
  { id: "obito-uchiwa-enfant", name: "Obito Uchiwa (Enfant)", base: "Obito Uchiwa", variant: "Enfant", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/obito-uchiwa-enfant/image" },
  { id: "obito-uchiwa-receptacle-de-jubi", name: "Obito Uchiwa (Réceptacle de Jûbi)", base: "Obito Uchiwa", variant: "Réceptacle de Jûbi", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/obito-uchiwa-receptacle-de-jubi/image" },
  { id: "obito-uchiwa-fou-furieux", name: "Obito Uchiwa (Fou furieux)", base: "Obito Uchiwa", variant: "Fou furieux", section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/obito-uchiwa-fou-furieux/image" },
  { id: "nagato", name: "Nagato", base: "Nagato", variant: null, section: "Akatsuki & Obito", group: "Roster Principal", image: "/api/characters/nagato/image" },
  { id: "kaguya-otsutsuki", name: "Kaguya Ôtsutsuki", base: "Kaguya Ôtsutsuki", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/kaguya-otsutsuki/image" },
  { id: "indra-otsutsuki", name: "Indra Ôtsutsuki", base: "Indra Ôtsutsuki", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/indra-otsutsuki/image" },
  { id: "asura-otsutsuki", name: "Asura Ôtsutsuki", base: "Asura Ôtsutsuki", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/asura-otsutsuki/image" },
  { id: "madara-uchiwa-base-reincarne", name: "Madara Uchiwa (Base / Réincarné)", base: "Madara Uchiwa", variant: "Base / Réincarné", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/madara-uchiwa-base-reincarne/image" },
  { id: "madara-uchiwa-rikudo", name: "Madara Uchiwa (Rikudô)", base: "Madara Uchiwa", variant: "Rikudô", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/madara-uchiwa-rikudo/image" },
  { id: "madara-uchiwa-reincarnation-achevee", name: "Madara Uchiwa (Réincarnation achevée)", base: "Madara Uchiwa", variant: "Réincarnation achevée", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/madara-uchiwa-reincarnation-achevee/image" },
  { id: "hashirama-senju-base", name: "Hashirama Senjû (Base)", base: "Hashirama Senjû", variant: "Base", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/hashirama-senju-base/image" },
  { id: "hashirama-senju-reincarne", name: "Hashirama Senjû (Réincarné)", base: "Hashirama Senjû", variant: "Réincarné", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/hashirama-senju-reincarne/image" },
  { id: "tobirama-senju", name: "Tobirama Senjû", base: "Tobirama Senjû", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/tobirama-senju/image" },
  { id: "hiruzen-sarutobi", name: "Hiruzen Sarutobi", base: "Hiruzen Sarutobi", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/hiruzen-sarutobi/image" },
  { id: "minato-namikaze-base", name: "Minato Namikaze (Base)", base: "Minato Namikaze", variant: "Base", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/minato-namikaze-base/image" },
  { id: "minato-namikaze-reincarne", name: "Minato Namikaze (Réincarné)", base: "Minato Namikaze", variant: "Réincarné", section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/minato-namikaze-reincarne/image" },
  { id: "kushina-uzumaki", name: "Kushina Uzumaki", base: "Kushina Uzumaki", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/kushina-uzumaki/image" },
  { id: "rin-nohara", name: "Rin Nohara", base: "Rin Nohara", variant: null, section: "Dieux Ôtsutsuki & Fondateurs", group: "Roster Principal", image: "/api/characters/rin-nohara/image" },
  { id: "hanabi-hyuga-shippuden", name: "Hanabi Hyûga (Shippuden)", base: "Hanabi Hyûga", variant: "Shippuden", section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/hanabi-hyuga-shippuden/image" },
  { id: "hanabi-hyuga-version-boruto", name: "Hanabi Hyûga (Version Boruto)", base: "Hanabi Hyûga", variant: "Version Boruto", section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/hanabi-hyuga-version-boruto/image" },
  { id: "shisui-uchiwa", name: "Shisui Uchiwa", base: "Shisui Uchiwa", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/shisui-uchiwa/image" },
  { id: "a-quatrieme-raikage", name: "A (Quatrième Raikage)", base: "A", variant: "Quatrième Raikage", section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/a-quatrieme-raikage/image" },
  { id: "mei-terumi", name: "Mei Terumi", base: "Mei Terumi", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/mei-terumi/image" },
  { id: "onoki", name: "Ônoki", base: "Ônoki", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/onoki/image" },
  { id: "danzo-shimura", name: "Danzô Shimura", base: "Danzô Shimura", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/danzo-shimura/image" },
  { id: "darui-base", name: "Darui (Base)", base: "Darui", variant: "Base", section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/darui-base/image" },
  { id: "darui-version-boruto", name: "Darui (Version Boruto)", base: "Darui", variant: "Version Boruto", section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/darui-version-boruto/image" },
  { id: "mifune", name: "Mifune", base: "Mifune", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/mifune/image" },
  { id: "hanzo", name: "Hanzô", base: "Hanzô", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/hanzo/image" },
  { id: "chiyo", name: "Chiyo", base: "Chiyo", variant: null, section: "Hanabi & Kage / Chefs de village", group: "Roster Principal", image: "/api/characters/chiyo/image" },
  { id: "killer-bee-base", name: "Killer Bee (Base)", base: "Killer Bee", variant: "Base", section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/killer-bee-base/image" },
  { id: "killer-bee-peau-de-requin", name: "Killer Bee (Peau de requin)", base: "Killer Bee", variant: "Peau de requin", section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/killer-bee-peau-de-requin/image" },
  { id: "iruka-umino", name: "Iruka Umino", base: "Iruka Umino", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/iruka-umino/image" },
  { id: "yugito-nii", name: "Yugito Nii", base: "Yugito Nii", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/yugito-nii/image" },
  { id: "yagura", name: "Yagura", base: "Yagura", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/yagura/image" },
  { id: "roshi", name: "Rôshi", base: "Rôshi", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/roshi/image" },
  { id: "han", name: "Han", base: "Han", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/han/image" },
  { id: "utakata", name: "Utakata", base: "Utakata", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/utakata/image" },
  { id: "fu", name: "Fû", base: "Fû", variant: null, section: "Jinchûriki & Iruka", group: "Roster Principal", image: "/api/characters/fu/image" },
  { id: "zabuza-momochi", name: "Zabuza Momochi", base: "Zabuza Momochi", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/zabuza-momochi/image" },
  { id: "haku", name: "Haku", base: "Haku", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/haku/image" },
  { id: "kimimaro", name: "Kimimaro", base: "Kimimaro", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/kimimaro/image" },
  { id: "sakon-ukon", name: "Sakon / Ukon", base: "Sakon / Ukon", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/sakon-ukon/image" },
  { id: "kidomaru", name: "Kidômaru", base: "Kidômaru", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/kidomaru/image" },
  { id: "tayuya", name: "Tayuya", base: "Tayuya", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/tayuya/image" },
  { id: "jirobo", name: "Jirôbô", base: "Jirôbô", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/jirobo/image" },
  { id: "4e-kazekage-rasa", name: "4e Kazekage (Rasa)", base: "4e Kazekage", variant: "Rasa", section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/4e-kazekage-rasa/image" },
  { id: "3e-raikage-a", name: "3e Raikage (A)", base: "3e Raikage", variant: "A", section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/3e-raikage-a/image" },
  { id: "2e-tsuchikage-mu", name: "2e Tsuchikage (Mû)", base: "2e Tsuchikage", variant: "Mû", section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/2e-tsuchikage-mu/image" },
  { id: "2e-mizukage-gengetsu-hozuki", name: "2e Mizukage (Gengetsu Hôzuki)", base: "2e Mizukage", variant: "Gengetsu Hôzuki", section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/2e-mizukage-gengetsu-hozuki/image" },
  { id: "mecha-naruto", name: "Mécha-Naruto", base: "Mécha-Naruto", variant: null, section: "Ninjas déserteurs, Quartet du Son & Kage réincarnés", group: "Roster Principal", image: "/api/characters/mecha-naruto/image" },
  { id: "boruto-uzumaki-base", name: "Boruto Uzumaki (Base)", base: "Boruto Uzumaki", variant: "Base", section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/boruto-uzumaki-base/image" },
  { id: "boruto-uzumaki-kama", name: "Boruto Uzumaki (Kâma)", base: "Boruto Uzumaki", variant: "Kâma", section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/boruto-uzumaki-kama/image" },
  { id: "boruto-uzumaki-examen-des-chunin", name: "Boruto Uzumaki (Examen des Chûnin)", base: "Boruto Uzumaki", variant: "Examen des Chûnin", section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/boruto-uzumaki-examen-des-chunin/image" },
  { id: "boruto-uzumaki-outil-de-ninja-experimente", name: "Boruto Uzumaki (Outil de ninja expérimenté)", base: "Boruto Uzumaki", variant: "Outil de ninja expérimenté", section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/boruto-uzumaki-outil-de-ninja-experimente/image" },
  { id: "sarada-uchiwa-base", name: "Sarada Uchiwa (Base)", base: "Sarada Uchiwa", variant: "Base", section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/sarada-uchiwa-base/image" },
  { id: "sarada-uchiwa-mille-oiseaux", name: "Sarada Uchiwa (Mille oiseaux)", base: "Sarada Uchiwa", variant: "Mille oiseaux", section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/sarada-uchiwa-mille-oiseaux/image" },
  { id: "mitsuki", name: "Mitsuki", base: "Mitsuki", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/mitsuki/image" },
  { id: "kawaki", name: "Kawaki", base: "Kawaki", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/kawaki/image" },
  { id: "kinshiki-otsutsuki", name: "Kinshiki Ôtsutsuki", base: "Kinshiki Ôtsutsuki", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/kinshiki-otsutsuki/image" },
  { id: "momoshiki-otsutsuki", name: "Momoshiki Ôtsutsuki", base: "Momoshiki Ôtsutsuki", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/momoshiki-otsutsuki/image" },
  { id: "jigen", name: "Jigen", base: "Jigen", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/jigen/image" },
  { id: "koji-kashin", name: "Koji Kashin", base: "Koji Kashin", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/koji-kashin/image" },
  { id: "delta", name: "Delta", base: "Delta", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/delta/image" },
  { id: "boro", name: "Boro", base: "Boro", variant: null, section: "Nouvelle Génération (Ère Boruto) & Kara", group: "Roster Principal", image: "/api/characters/boro/image" },
  { id: "hagoromo-otsutsuki", name: "Hagoromo Ôtsutsuki", base: "Hagoromo Ôtsutsuki", variant: null, section: "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)", group: "DLC & Mise à jour", image: "/api/characters/hagoromo-otsutsuki/image", note: "DLC Pack 1" },
  { id: "isshiki-otsutsuki", name: "Isshiki Ôtsutsuki", base: "Isshiki Ôtsutsuki", variant: null, section: "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)", group: "DLC & Mise à jour", image: "/api/characters/isshiki-otsutsuki/image", note: "DLC Pack 2" },
  { id: "kurenai-yuhi", name: "Kurenai Yûhi", base: "Kurenai Yûhi", variant: null, section: "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)", group: "DLC & Mise à jour", image: "/api/characters/kurenai-yuhi/image", note: "DLC Pack 3" },
  { id: "kawaki-progression-du-kama", name: "Kawaki (Progression du Kâma)", base: "Kawaki", variant: "Progression du Kâma", section: "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)", group: "DLC & Mise à jour", image: "/api/characters/kawaki-progression-du-kama/image", note: "DLC Pack 4", keywords: ["kawasshiki", "kawashiki"] },
  { id: "boruto-uzumaki-progression-du-kama", name: "Boruto Uzumaki (Progression du Kâma)", base: "Boruto Uzumaki", variant: "Progression du Kâma", section: "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)", group: "DLC & Mise à jour", image: "/api/characters/boruto-uzumaki-progression-du-kama/image", note: "DLC Pack 5", keywords: ["borushiki"] },
  { id: "nanashi-uchiwa", name: "Nanashi Uchiwa", base: "Nanashi Uchiwa", variant: null, section: "2. Personnages ajoutés (DLC Season Pass 1 & Mise à jour gratuite)", group: "DLC & Mise à jour", image: "/api/characters/nanashi-uchiwa/image", note: "Mise à jour gratuite" },
];

export const CHARACTER_BY_ID: ReadonlyMap<string, Character> = new Map(
  CHARACTERS.map((character) => [character.id, character]),
);

export function getCharacter(id: string): Character | undefined {
  return CHARACTER_BY_ID.get(id);
}

export function getCharacters(ids: readonly string[]): Character[] {
  return ids.map((id) => CHARACTER_BY_ID.get(id)).filter((c): c is Character => Boolean(c));
}

export function isCharacterId(id: string): boolean {
  return CHARACTER_BY_ID.has(id);
}

/** Normalise une recherche (accents, casse, espaces) pour les noms et mots-clés. */
export function normalizeCharacterQuery(value: string): string {
  return value
    .replace(/['’]/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .trim();
}

/** Texte recherchable d'un personnage : nom, variante, catégorie, note et mots-clés. */
export function characterSearchText(character: Character): string {
  return [
    character.name,
    character.base,
    character.variant ?? "",
    character.section,
    character.note ?? "",
    ...(character.keywords ?? []),
  ].join(" ");
}

/**
 * Correspondance souple : sous-chaîne (pour la saisie partielle) OU tous les
 * mots de la recherche présents dans n'importe quel ordre, accents, casse et
 * ponctuation ignorés. Ainsi un mot-clé « Sasuke Kirin » se retrouve avec
 * « sasuke kirin », « kirin sasuke », « kirin », « sasuke ki… », etc.
 */
export function characterMatchesQuery(character: Character, query: string): boolean {
  const q = normalizeCharacterQuery(query);
  if (!q) return true;
  const haystack = normalizeCharacterQuery(characterSearchText(character));
  if (haystack.includes(q)) return true;
  const words = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length < 2) return false;
  const haystackWords = haystack.split(/[^a-z0-9]+/).filter(Boolean);
  return words.every((word) => haystackWords.some((candidate) => candidate.startsWith(word)));
}
