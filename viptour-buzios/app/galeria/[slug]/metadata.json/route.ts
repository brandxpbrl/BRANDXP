import { portalConfig } from "@/config/portal";
import { artworks, collections, originalArtworkImage } from "@/lib/orbis-gallery";

export function generateStaticParams() {
  return artworks.map(({ slug }) => ({ slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artwork = artworks.find(art => art.slug === slug);
  if (!artwork) return Response.json({ error: "Obra no encontrada" }, { status: 404 });

  const attributes = [
    { trait_type: "Colección", value: collections[artwork.collection].title },
    { trait_type: "Estado", value: "Lanzamiento NFT en preparación" },
  ];
  if (artwork.collection === "manual") {
    attributes.push({ trait_type: "Técnica", value: "Composición manual en Canva, sin IA" });
  }
  if (artwork.simulator) {
    const { mode, source, width, height } = artwork.simulator;
    if (mode) attributes.push({ trait_type: "Modo de simulación", value: mode });
    if (source) attributes.push({ trait_type: "Fuente de simulación", value: source });
    attributes.push({ trait_type: "Resolución de origen", value: `${width} × ${height}` });
  }

  return Response.json({
    name: artwork.title,
    description: artwork.description,
    image: new URL(originalArtworkImage(artwork), portalConfig.url).href,
    external_url: new URL(`/galeria/${artwork.slug}`, portalConfig.url).href,
    artist: "Felipe Vallejo López",
    attributes,
  }, {
    headers: { "Content-Disposition": `attachment; filename="${artwork.slug}.json"` },
  });
}
