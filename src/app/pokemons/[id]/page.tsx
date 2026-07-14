import Link from "next/link";
import type { Metadata } from "next";
import { getFullDetail } from "@/app/pokemons/services";
import DetailView from "@/app/pokemons/DetailView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const { detail, genus } = await getFullDetail(Number(id));
    const name = detail.name[0].toUpperCase() + detail.name.slice(1);
    return {
      title: `#${String(detail.id).padStart(4, "0")} ${name} — Pokédex`,
      description: genus || `Data for ${name}.`,
    };
  } catch {
    return { title: "Pokédex" };
  }
}

// Full server-rendered detail page: shown on hard navigation / refresh / share.
export default async function DetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getFullDetail(Number(id));
  return (
    <main className="min-h-screen bg-[#8f1712] p-4">
      <div className="mx-auto max-w-[460px]">
        <Link
          href="/pokemons"
          className="mb-3 inline-block border-[3px] border-[#14110f] bg-[#fbfbf7] px-3 py-2 text-[11px] text-[#14110f] shadow-[3px_3px_0_#14110f]"
          style={{ fontFamily: "var(--font-silk)" }}
        >
          ◀ BACK TO DEX
        </Link>
        <div className="border-[5px] border-[#14110f]">
          <DetailView data={data} />
        </div>
      </div>
    </main>
  );
}
