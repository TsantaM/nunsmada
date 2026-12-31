import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { getCharacter, type Character } from "@/lib/characters";

const IMAGE_EXTENSIONS = [
  { ext: "png", mime: "image/png" },
  { ext: "webp", mime: "image/webp" },
  { ext: "jpg", mime: "image/jpeg" },
  { ext: "jpeg", mime: "image/jpeg" },
] as const;

const PALETTES = [
  ["#f97316", "#7c3aed"],
  ["#0ea5e9", "#6d28d9"],
  ["#f43f5e", "#d97706"],
  ["#10b981", "#0284c7"],
];

export type CharacterImage = {
  body: Buffer | string;
  contentType: string;
};

function hash(id: string) {
  let value = 0;
  for (let i = 0; i < id.length; i++) value = (value + id.charCodeAt(i) * (i + 1)) % 997;
  return value;
}

function initialsFor(character: Character) {
  const words = character.base
    .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function placeholderSvg(character: Character): string {
  const [start, end] = PALETTES[hash(character.id) % PALETTES.length];
  const initials = escapeXml(initialsFor(character));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${start}" stop-opacity="0.32"/>
    <stop offset="1" stop-color="${end}" stop-opacity="0.32"/>
  </linearGradient></defs>
  <rect width="128" height="128" fill="#11141d"/>
  <rect width="128" height="128" fill="url(#g)"/>
  <text x="64" y="67" dominant-baseline="central" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="46" font-weight="900" letter-spacing="-2" fill="#f4f4f5" fill-opacity="0.85">${initials}</text>
</svg>`;
}

/** Sert le portrait déposé dans public/characters/<id>.<ext>, ou un placeholder SVG. */
export function getCharacterImage(id: string): CharacterImage | null {
  const character = getCharacter(id);
  if (!character) return null;

  const dir = path.join(process.cwd(), "public", "characters");
  for (const { ext, mime } of IMAGE_EXTENSIONS) {
    const file = path.join(dir, `${character.id}.${ext}`);
    if (existsSync(file)) {
      return { body: readFileSync(file), contentType: mime };
    }
  }

  return { body: placeholderSvg(character), contentType: "image/svg+xml" };
}
