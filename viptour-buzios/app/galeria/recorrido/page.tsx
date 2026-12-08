import type { Metadata } from "next";
import { artworks } from "@/lib/orbis-gallery";
import GalleryWalk from "./GalleryWalk";

export const metadata: Metadata = {
  title: "Recorrido de la Galería ORBIS",
  description: "Recorré las vitrinas de Galería ORBIS y descubrí las obras de simulador y las piezas de arte manual.",
  alternates: { canonical: "/galeria/recorrido" },
};

export default async function GalleryWalkPage({ searchParams }: { searchParams: Promise<{ volver?: string; obra?: string; modo?: string }> }) {
  const { volver, obra, modo } = await searchParams;
  const resume = volver === "1" || artworks.some(art => art.slug === obra);
  const initialFreeWalk = modo !== "foto";
  return <GalleryWalk key={`${volver}/${obra}/${modo}`} resume={resume} initialArtwork={obra}
    initialFreeWalk={initialFreeWalk} restoreWalk={volver === "1" && initialFreeWalk} />;
}
