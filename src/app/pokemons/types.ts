export interface PokemonRef {
  id: number;
  name: string;
  url: string;
}

export interface PokemonDetail {
  id: number;
  name: string;
  height: number;
  weight: number;
  base_experience: number;
  sprites: { front_default: string | null };
  types: { slot: number; type: { name: string } }[];
  abilities: { is_hidden: boolean; ability: { name: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
  species: { url: string };
  cries?: { latest?: string; legacy?: string };
}

export interface Species {
  gender_rate: number;
  capture_rate: number;
  flavor_text_entries: { flavor_text: string; language: { name: string } }[];
  genera: { genus: string; language: { name: string } }[];
  evolution_chain: { url: string };
}

export interface EvoLink {
  species: { name: string; url: string };
  evolves_to: EvoLink[];
}

export interface EvolutionChain {
  chain: EvoLink;
}

export type ThemeName = "light" | "dark";
export type ViewMode = "grid" | "list";
export type SortKey =
  | "number" | "name" | "total"
  | "hp" | "attack" | "defense"
  | "special-attack" | "special-defense" | "speed";
