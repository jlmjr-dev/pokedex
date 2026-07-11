const colors: Record<string, string> = {
  grass: "#5CA93B",
  poison: "#7b3f99",
  fire: "#C4231C",
  flying: "#509FA9",
  water: "#2256B8",
  bug: "#8a9b1e",
  normal: "#A19E94",
  electric: "#d6a908",
  ground: "#A0761F",
  fighting: "#A73719",
  psychic: "#92408B",
  rock: "#909275",
  steel: "#6D808a",
  ice: "#66A3D4",
  ghost: "#353D84",
  dragon: "#E67D24",
  dark: "#4B423B",
  fairy: "#DC5495",
  cosmic: "#AB5651",
  sound: "#418E9B",
  light: "#DFDF6E",
  cyber: "#19AC6B",
};

export default colors;
export const typeColor = (t: string) => colors[t] || "#8f8c7f";
