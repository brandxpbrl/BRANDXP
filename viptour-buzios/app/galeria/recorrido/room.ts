import { artworks, type Collection } from "@/lib/orbis-gallery";

const collectionOrder: Collection[] = ["simuladores", "manual", "otras"];
const orderedArtworks = collectionOrder.flatMap(collection => artworks.filter(art => art.collection === collection));
export const exhibits = orderedArtworks.map((art, index) => ({
  art,
  x: index % 2 === 0 ? 265 : -265,
  z: 420 + index * 490,
}));
export const hall = { width: 900, height: 530, length: exhibits.at(-1)!.z + 640, eye: 155 };

export type View = { x: number; z: number; yaw: number };
export const entrance: View = { x: 0, z: 0, yaw: 0 };
const storageKey = "orbis-gallery-view";

export function viewOfExhibit({ x, z }: (typeof exhibits)[number]): View {
  const cameraX = Math.sign(x) * 120;
  const distance = 340;
  return { x: cameraX, z: z - distance, yaw: Math.atan2(x - cameraX, distance) * 180 / Math.PI };
}

export function keepInside(view: View): View {
  const yaw = ((view.yaw % 360) + 540) % 360 - 180;
  return {
    x: Math.min(150, Math.max(-150, view.x)),
    z: Math.min(hall.length - 150, Math.max(-45, view.z)),
    yaw,
  };
}

export function restoreView(fallback: View): View {
  try {
    const view = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (view && [view.x, view.z, view.yaw].every(Number.isFinite)) return keepInside(view);
  } catch {
    // The walk still works if browser storage is unavailable.
  }
  return fallback;
}

export function saveView(view: View) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(view));
  } catch {
    // Browser storage is optional.
  }
}
