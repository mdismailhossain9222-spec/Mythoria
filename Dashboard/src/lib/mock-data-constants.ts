// Lightweight constants shared by UI filters (kept separate so the
// heavy demo generator in mock-data.ts stays code-split).
import type { EntryType } from "./types";

export const REALMS = ["Crimson Reach", "Nyx Hollow", "Aurelia", "Ironvale", "Verdant Deep", "Skyward Spire", "Obsidian Coast", "Ember Wastes"];
export const ENTRY_TYPES: EntryType[] = ["Lore", "Character", "Artifact", "Realm", "Quest", "Chronicle"];
