import { getPokemonList } from "@/app/pokemons/services";
import PokedexApp from "@/app/pokemons/PokedexApp";

// Server component: the full list is fetched on the server (cached for a day)
// and streamed into the client app as `initial`, so there is no boot spinner.
export default async function PokemonsPage() {
  const initial = await getPokemonList();
  return <PokedexApp initial={initial} />;
}
