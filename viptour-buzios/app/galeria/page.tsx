import type { Metadata } from "next";
import Link from "next/link";
import { artworkImage, artworks, collections, type Collection } from "@/lib/orbis-gallery";
import { ArtworkShowcase } from "./ArtworkShowcase";
import styles from "./gallery.module.css";

const title = "Galería ORBIS · Arte digital";
const description = "Primera selección de obras digitales de Felipe Vallejo López. La galería reúne piezas de simulador y arte manual en Canva, con un lanzamiento NFT en preparación.";
const featured = artworks[0];
const collectionOrder: Collection[] = ["simuladores", "manual", "otras"];
const images = [artworkImage(featured.slug)];

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/galeria" },
  openGraph: { title, description, url: "/galeria", images },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function GalleryPage() {
  return (
    <main className={styles.room}>
      <section className={`${styles.stage} px-6 pb-16 pt-28 text-center md:pb-24`}>
        <h1 className="font-serif text-4xl md:text-6xl">Galería ORBIS</h1>
        <p className="mt-3 text-xs uppercase tracking-[0.24em] text-[#ceb283]">Primera selección · Lanzamiento NFT en preparación</p>
        <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-[#e0d6c6] md:text-base">
          Felipe Vallejo López explora cómo la luz, la geometría y la repetición dan forma a un espacio. La galería reúne piezas creadas con sus simuladores y obras hechas manualmente en Canva, sin IA.
        </p>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#c8bfaf]">
          Las obras de esta selección se lanzarán como NFT. Podés recorrerlas y descargar el JSON de cada pieza desde su ficha. Se incorporarán más obras a medida que avance la colección.
        </p>
        <Link href="/galeria/recorrido" className="mt-6 inline-block border border-[#96794e] bg-black/60 px-5 py-3 text-sm text-[#efe6d6] hover:border-[#f0d6a3]">
          Entrar al salón
        </Link>
        <div className="mx-auto mt-8 max-w-5xl">
          <Link href={`/galeria/${featured.slug}`} className="group block focus-visible:outline focus-visible:outline-offset-8 focus-visible:outline-[#ceb283]">
            <figure>
              <ArtworkShowcase art={featured} featured />
              <figcaption className="mt-5 font-serif text-2xl md:text-3xl" lang="en">{featured.title}</figcaption>
            </figure>
            <span className="mt-3 inline-block text-sm text-[#ceb283] group-hover:underline">Ver obra original</span>
          </Link>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#c8bfaf]">{featured.description}</p>
        </div>
        <a href="#coleccion" className="mt-8 inline-block text-sm text-[#ceb283] underline underline-offset-8">Recorrer la colección</a>
      </section>
      <div id="coleccion" className="mx-auto max-w-6xl scroll-mt-28 px-6 pb-28 pt-16">
        <h2 className="text-center font-serif text-4xl">La colección</h2>
        <nav aria-label="Colecciones de la galería" className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-[#ceb283]">
          {collectionOrder.map(id => <a key={id} href={`#${id}`} className="underline underline-offset-4">{collections[id].title}</a>)}
        </nav>
        {collectionOrder.map(id => {
          const { title, description } = collections[id];
          const works = artworks.filter(art => art.collection === id);
          return (
            <section key={id} id={id} aria-labelledby={`${id}-heading`} className="mt-20 scroll-mt-28 border-t border-[#725d3e] pt-10 text-center">
              <h3 id={`${id}-heading`} className="font-serif text-3xl">{title}</h3>
              {description && <p className="mt-3 text-sm text-[#c8bfaf]">{description}</p>}
              <Link href={`/galeria/recorrido?obra=${works[0].slug}`} className="mt-4 inline-block text-sm text-[#ceb283] underline underline-offset-4">
                Ver en el salón<span className="sr-only"> · {title}</span>
              </Link>
              <ul className="mt-10 grid items-start gap-x-16 gap-y-16 md:grid-cols-2">
                {works.map(art => (
                  <li key={art.slug}>
                    <Link href={`/galeria/${art.slug}`} className="group block focus-visible:outline focus-visible:outline-offset-8 focus-visible:outline-[#ceb283]">
                      <figure>
                        <ArtworkShowcase art={art} />
                        <figcaption className="mt-5 font-serif text-2xl" lang="en">{art.title}</figcaption>
                      </figure>
                      <span className="mt-3 inline-block text-sm text-[#ceb283] group-hover:underline">Ver obra</span>
                    </Link>
                    <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#c8bfaf]">{art.description}</p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
