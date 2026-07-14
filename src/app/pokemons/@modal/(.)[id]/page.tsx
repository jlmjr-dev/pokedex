import { getFullDetail } from "@/app/pokemons/services";
import Modal from "@/app/pokemons/Modal";
import DetailView from "@/app/pokemons/DetailView";

// Intercepting route: when navigating from /pokemons, this renders as an
// overlay on top of the still-mounted list (scroll position preserved).
export default async function InterceptedDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getFullDetail(Number(id));
  return (
    <Modal>
      <DetailView data={data} />
    </Modal>
  );
}
