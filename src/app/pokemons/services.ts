import {
  PokemonRef,
  PokemonDetail,
  Species,
  EvolutionChain,
  EvoLink,
} from "@/app/pokemons/types";

const API = "https://pokeapi.co/api/v2";

const idFromUrl = (url: string): number | null => {
  const m = url.match(/\/(\d+)\/?$/);
  return m ? Number(m[1]) : null;
};

/**
 * `next: { revalidate }` makes these fetches cacheable on the server (deduped
 * within a render, and cached across requests). On the client the option is a
 * harmless no-op, so the same functions run in both places.
 */
const DAY = 60 * 60 * 24;

export async function getPokemonList(): Promise<PokemonRef[]> {
  const res = await fetch(`${API}/pokemon?limit=100000&offset=0`, {
    next: { revalidate: DAY },
  });
  const data = await res.json();
  const list: PokemonRef[] = [];
  for (const p of data.results as { name: string; url: string }[]) {
    const id = idFromUrl(p.url);
    if (id == null || id > 1025) continue;
    list.push({ id, name: p.name, url: p.url });
  }
  return list.sort((a, b) => a.id - b.id);
}

export async function getPokemonDetail(id: number): Promise<PokemonDetail> {
  const res = await fetch(`${API}/pokemon/${id}`, { next: { revalidate: DAY } });
  return res.json();
}

export async function getTypeIds(name: string): Promise<Set<number>> {
  const res = await fetch(`${API}/type/${name}`, { next: { revalidate: DAY } });
  const data = await res.json();
  const set = new Set<number>();
  for (const e of data.pokemon as { pokemon: { url: string } }[]) {
    const id = idFromUrl(e.pokemon.url);
    if (id != null && id <= 1025) set.add(id);
  }
  return set;
}

export async function getSpecies(url: string): Promise<Species> {
  const res = await fetch(url, { next: { revalidate: DAY } });
  return res.json();
}

export async function getEvolutionChain(url: string): Promise<EvolutionChain> {
  const res = await fetch(url, { next: { revalidate: DAY } });
  return res.json();
}

export interface FullDetail {
  detail: PokemonDetail;
  species: Species;
  flavor: string;
  genus: string;
  evo: { name: string; id: number }[];
}

/** Everything the detail view needs — fetched together (server or client). */
export async function getFullDetail(id: number): Promise<FullDetail> {
  const detail = await getPokemonDetail(id);
  const species = await getSpecies(detail.species.url);
  const flavor = (
    species.flavor_text_entries.find((e) => e.language.name === "en")?.flavor_text || ""
  ).replace(/[\f\n\r]/g, " ");
  const genus = species.genera.find((g) => g.language.name === "en")?.genus || "";

  let evo: { name: string; id: number }[] = [];
  try {
    const chain = await getEvolutionChain(species.evolution_chain.url);
    const out: { name: string; id: number }[] = [];
    const walk = (n?: EvoLink) => {
      if (!n) return;
      const eid = idFromUrl(n.species.url);
      if (eid != null) out.push({ name: n.species.name, id: eid });
      (n.evolves_to || []).forEach(walk);
    };
    walk(chain.chain);
    evo = out;
  } catch {}

  return { detail, species, flavor, genus, evo };
}

export const spriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

export const artworkUrl = (id: number, shiny = false) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${
    shiny ? "shiny/" : ""
  }${id}.png`;
