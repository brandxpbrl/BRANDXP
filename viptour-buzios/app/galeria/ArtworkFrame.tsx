import type { CSSProperties } from "react";
import Image from "next/image";
import { originalArtworkImage, type Artwork } from "@/lib/orbis-gallery";
import styles from "./gallery.module.css";

export function ArtworkFrame({ art, height }: { art: Artwork; height: string }) {
  return (
    <div
      className={styles.frame}
      style={{ "--art-height": height, "--art-ratio": art.width / art.height } as CSSProperties}
    >
      <Image
        src={originalArtworkImage(art)}
        alt={art.alt}
        width={art.width}
        height={art.height}
        loading="eager"
        unoptimized
      />
    </div>
  );
}
