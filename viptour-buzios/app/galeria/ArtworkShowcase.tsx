import Image from "next/image";
import { artworkImage, type Artwork } from "@/lib/orbis-gallery";
import styles from "./gallery.module.css";

export function ArtworkShowcase({ art, featured = false }: { art: Artwork; featured?: boolean }) {
  return (
    <div className={`${styles.showcase} ${featured ? styles.featured : ""}`}>
      <div className={styles.glass}>
        <div className={styles.glassFace}>
          <Image
            src={artworkImage(art.slug)}
            alt={art.alt}
            width={art.width}
            height={art.height}
            sizes={featured ? "(max-width: 768px) 62vw, 480px" : "(max-width: 768px) 62vw, 300px"}
            loading={featured ? "eager" : "lazy"}
          />
        </div>
      </div>
    </div>
  );
}
