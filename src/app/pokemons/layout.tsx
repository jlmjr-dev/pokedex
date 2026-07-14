// Parallel route slot: renders the list (children) plus an optional @modal slot.
// Clicking a card soft-navigates to /pokemons/[id], which the intercepting
// route (@modal/(.)[id]) renders as an overlay — while a hard load / refresh of
// /pokemons/[id] renders the full server detail page instead.
export default function PokemonsLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
