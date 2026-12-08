import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { artworkImage, artworks, collections } from "@/lib/orbis-gallery";
import { ArtworkFrame } from "../ArtworkFrame";
import styles from "../gallery.module.css";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ desde?: string }> };

export function generateStaticParams() {
  return artworks.map(({ slug }) => ({ slug }));
}

async function getArtwork(params: Props["params"]) {
  const { slug } = await params;
  const artwork = artworks.find((entry) => entry.slug === slug);
  if (!artwork) notFound();
  return artwork;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const art = await getArtwork(params);
  const title = `${art.title} | Galería ORBIS`;
  const url = `/galeria/${art.slug}`;
  const images = [{ url: artworkImage(art.slug), alt: art.alt, width: art.width, height: art.height }];
  return { title: { absolute: title }, description: art.description, alternates: { canonical: url },
    openGraph: { title, description: art.description, url, images },
    twitter: { card: "summary_large_image", title, description: art.description, images } };
}

export default async function ArtworkPage({ params, searchParams }: Props) {
  const art = await getArtwork(params);
  const { desde } = await searchParams;
  const fromWalk = desde === "sala" || desde === "foto";
  const returnHref = fromWalk ? `/galeria/recorrido?volver=1&obra=${art.slug}&modo=${desde === "foto" ? "foto" : "libre"}` : `/galeria#${art.collection}`;
  return (
    <main className={`${styles.room} ${styles.plate} min-h-screen px-6 pb-24 pt-32`}>
      <article className="mx-auto max-w-4xl">
        <Link href={returnHref} className="text-[#c6aa75] underline underline-offset-4">
          {fromWalk ? "Volver al recorrido" : "Volver a la galería"}
        </Link>
        <figure className="mt-10">
          <ArtworkFrame art={art} height="min(72svh, 860px)" />
          <figcaption className="mt-8 text-center">
            <p className="mb-3 text-xs uppercase tracking-[0.2em] text-[#c6aa75]">{collections[art.collection].title}</p>
            <h1 className="font-serif text-4xl md:text-5xl" lang="en">{art.title}</h1>
            <p className="mt-4 text-[#c8bfaf]">{art.description}</p>
            {art.collection === "manual" && <p className="mt-3 text-sm text-[#c6aa75]">{collections.manual.description}</p>}
            <p className="mt-5 text-sm text-[#c6aa75]">Lanzamiento NFT en preparación</p>
            <a href={`/galeria/${art.slug}/metadata.json`} download={`${art.slug}.json`} className="mt-3 inline-block text-sm text-[#e0c293] underline underline-offset-4">
              Descargar metadatos JSON
            </a>
          </figcaption>
        </figure>
        <div className="mx-auto mt-12 grid max-w-3xl gap-8 border-t border-[#725d3e] pt-8 text-sm leading-relaxed text-[#c8bfaf] sm:grid-cols-2">
          <section>
            <h2 className="mb-2 font-serif text-lg text-[#efe6d6]">Descripción visual</h2>
            <p>{art.alt}</p>
          </section>
          {art.curation && <section lang="en">
            <h2 className="mb-2 font-serif text-lg text-[#efe6d6]">Curatorial note</h2>
            <p>{art.curation}</p>
          </section>}
        </div>
      </article>
    </main>
  );
}
