"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { artworkImage, collections } from "@/lib/orbis-gallery";
import { entrance, exhibits, hall, keepInside, restoreView, saveView, type View } from "./room";
import styles from "./walk.module.css";

const keys: Record<string, string> = { w: "up", a: "left", s: "down", d: "right", ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const controls = [
  { key: "up", icon: "↑", label: "Avanzar" },
  { key: "left", icon: "←", label: "Mover a la izquierda" },
  { key: "down", icon: "↓", label: "Retroceder" },
  { key: "right", icon: "→", label: "Mover a la derecha" },
];

const photos = [
  { slug: "the-nested-threshold", name: "preview", hitArea: "16% 6% 12% 65%" },
  { slug: "the-folded-gate", name: "folded", hitArea: "11% 26% 10% 32%" },
];
const sharedVitrine = { name: "vitrina", hitArea: "12% 31% 10% 31%" };

type Props = { resume: boolean; initialArtwork?: string; initialFreeWalk: boolean };

export default function GalleryWalk({ resume, initialArtwork, initialFreeWalk }: Props) {
  const [active, setActive] = useState(resume);
  const [freeWalk, setFreeWalk] = useState(initialFreeWalk);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const immersive = fullscreen || expanded;
  const page = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState(() => Math.max(0, exhibits.findIndex(({ art }) => art.slug === initialArtwork)));
  const { art: selectedArtwork } = exhibits[selected];
  const activePhoto = photos.find(photo => photo.slug === selectedArtwork.slug) ?? sharedVitrine;
  const artworkHref = `/galeria/${selectedArtwork.slug}?desde=foto`;
  const scene = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const camera = useRef<View>(entrance);
  const destination = useRef<View | null>(null);
  const pressed = useRef(new Set<string>());
  const drag = useRef<{ id: number; start: number; previous: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === page.current);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  async function toggleFullscreen() {
    if (expanded) {
      setExpanded(false);
    } else if (document.fullscreenElement === page.current) {
      await document.exitFullscreen();
    } else if (page.current?.requestFullscreen) {
      try {
        await page.current.requestFullscreen();
      } catch {
        setExpanded(true);
      }
    } else {
      setExpanded(true);
    }
    if (!active) start();
    if (active) viewport.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (resume && initialFreeWalk) camera.current = restoreView();
  }, [resume, initialFreeWalk]);

  useEffect(() => {
    if (!active) return;
    viewport.current?.focus({ preventScroll: true });
    if (!freeWalk) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = performance.now();
    const clear = () => pressed.current.clear();
    window.addEventListener("blur", clear);

    function tick(now: number) {
      const seconds = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const view = camera.current;
      const forward = Number(pressed.current.has("up")) - Number(pressed.current.has("down"));
      const sideways = Number(pressed.current.has("right")) - Number(pressed.current.has("left"));
      const turn = Number(pressed.current.has("turnRight")) - Number(pressed.current.has("turnLeft"));
      if (forward || sideways || turn) {
        destination.current = null;
        const yaw = view.yaw + turn * 85 * seconds;
        const angle = yaw * Math.PI / 180;
        const step = 290 * seconds / Math.max(1, Math.hypot(forward, sideways));
        camera.current = keepInside({
          ...view,
          yaw,
          x: view.x + (forward * Math.sin(angle) + sideways * Math.cos(angle)) * step,
          z: view.z + (forward * Math.cos(angle) - sideways * Math.sin(angle)) * step,
        });
      } else if (destination.current) {
        const target = destination.current;
        const fraction = reduceMotion.matches ? 1 : 1 - Math.exp(-seconds * 5);
        camera.current = {
          x: view.x + (target.x - view.x) * fraction,
          z: view.z + (target.z - view.z) * fraction,
          yaw: view.yaw + keepInside({ ...entrance, yaw: target.yaw - view.yaw }).yaw * fraction,
        };
        if (Math.hypot(target.x - view.x, target.z - view.z, keepInside({ ...entrance, yaw: target.yaw - view.yaw }).yaw) < 1) {
          camera.current = target;
          destination.current = null;
        }
      }
      const { x, z, yaw } = camera.current;
      if (scene.current) scene.current.style.transform = `rotateY(${yaw}deg) translate3d(${-x}px, 0, ${z}px)`;
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [active, freeWalk]);

  function start() {
    setActive(true);
  }

  function advancePhoto(step: number) {
    setSelected(index => Math.max(0, Math.min(exhibits.length - 1, index + step)));
  }

  function approach(index: number) {
    const { x, z } = exhibits[index];
    pressed.current.clear();
    setSelected(index);
    destination.current = { x: x * 0.72, z: z - 310, yaw: Math.atan2(x * 0.28, 310) * 180 / Math.PI };
  }

  return (
    <main ref={page} className={`${styles.page} ${expanded ? styles.expanded : ""}`}>
      <header className={styles.header}>
        <div>
          <Link href="/galeria" className={styles.textLink}>Galería ORBIS</Link>
          <h1>Recorrido por la sala</h1>
        </div>
        <div className={styles.headerActions}>
          <Link href="/galeria#coleccion" className={styles.textLink}>Ver la colección</Link>
          {active && <button className={styles.fullscreenButton} type="button" onClick={() => {
            if (!freeWalk) approach(selected);
            setFreeWalk(!freeWalk);
          }}>{freeWalk ? "Vistas fotográficas" : "Recorrido libre 3D"}</button>}
          <button className={styles.fullscreenButton} type="button" onClick={toggleFullscreen} aria-pressed={fullscreen || expanded}>
            {fullscreen || expanded ? "Salir de pantalla completa" : "Pantalla completa"}
          </button>
        </div>
      </header>
      {active && !freeWalk ? (
        <>
          <p id="photo-help" className={styles.help}>Usá las flechas para recorrer la sala y tocá una vitrina para abrir la obra.</p>
          <div className={styles.photoViewport} ref={viewport} tabIndex={0}
            aria-label="Recorrido fotográfico" aria-describedby="photo-help"
            onKeyDown={event => {
              const key = keys[event.key] ?? keys[event.key.toLowerCase()];
              if (!key || event.altKey || event.ctrlKey || event.metaKey) return;
              event.preventDefault();
              advancePhoto(key === "up" || key === "right" ? 1 : -1);
              viewport.current?.focus({ preventScroll: true });
            }}>
            <div className={styles.photoScene}>
              {[...photos, sharedVitrine].map(({ name }) => (
                <div key={name} className={styles.photoView} data-current={name === activePhoto.name} aria-hidden="true">
                  <Image src={`/images/orbis/galeria/salon-${name}.webp`} alt="" fill unoptimized loading="eager" draggable={false} />
                </div>
              ))}
              {activePhoto === sharedVitrine && <div className={styles.photoArtwork}>
                <Image key={selectedArtwork.slug} src={artworkImage(selectedArtwork.slug)} alt="" fill unoptimized loading="eager" draggable={false} />
              </div>}
              <Link className={styles.photoHotspot} style={{ inset: activePhoto.hitArea }}
                href={artworkHref} aria-label={`Abrir ${selectedArtwork.title}`} prefetch={false} />
            </div>
          </div>
          <div className={styles.panel}>
            <div className={styles.movement} aria-label="Controles del recorrido fotográfico">
              <button type="button" data-direction="left" aria-label="Vista anterior" aria-disabled={selected === 0} onClick={() => advancePhoto(-1)}>←</button>
              <button type="button" data-direction="right" aria-label="Vista siguiente" aria-disabled={selected === exhibits.length - 1} onClick={() => advancePhoto(1)}>→</button>
              {immersive && <button type="button" data-direction="exit" aria-label="Salir de pantalla completa" onClick={toggleFullscreen}>×</button>}
            </div>
            <label className={styles.selector}>Elegir obra
              <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
                {Object.entries(collections).map(([collection, { title }]) => (
                  <optgroup key={collection} label={title}>
                    {exhibits.map(({ art }, index) => art.collection === collection && <option key={art.slug} value={index}>{art.title}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <Link className={styles.button} href={artworkHref} prefetch={false}>Abrir obra</Link>
          </div>
          <span className="sr-only" aria-live="polite">{collections[selectedArtwork.collection].title} · {selectedArtwork.title}</span>
        </>
      ) : active ? (
        <>
          <p id="walk-help" className={styles.help}>Usá WASD o las flechas para caminar. Arrastrá para mirar. En el celular, tocá una vitrina para acercarte.</p>
          <div
            className={styles.viewport}
            ref={viewport}
            tabIndex={0}
            aria-label="Sala de exposiciones interactiva"
            aria-describedby="walk-help"
            onBlur={() => pressed.current.clear()}
            onKeyDown={event => {
              const key = keys[event.key] ?? keys[event.key.toLowerCase()];
              if (!key || event.altKey || event.ctrlKey || event.metaKey || event.target !== event.currentTarget) return;
              event.preventDefault();
              pressed.current.add(key);
            }}
            onKeyUp={event => pressed.current.delete(keys[event.key] ?? keys[event.key.toLowerCase()])}
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0) return;
              suppressClick.current = false;
              drag.current = { id: event.pointerId, start: event.clientX, previous: event.clientX, moved: false };
              if (!(event.target instanceof Element && event.target.closest("a"))) event.currentTarget.focus({ preventScroll: true });
            }}
            onPointerMove={event => {
              const gesture = drag.current;
              if (!gesture || gesture.id !== event.pointerId) return;
              if (!gesture.moved && Math.abs(event.clientX - gesture.start) < 5) return;
              if (!gesture.moved) event.currentTarget.setPointerCapture(event.pointerId);
              gesture.moved = true;
              suppressClick.current = true;
              destination.current = null;
              const view = camera.current;
              camera.current = keepInside({ ...view, yaw: view.yaw - (event.clientX - gesture.previous) * 0.24 });
              gesture.previous = event.clientX;
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
            onPointerLeave={() => { if (!drag.current?.moved) drag.current = null; }}
          >
            <div className={styles.scene} ref={scene} style={{
              "--room-width": `${hall.width}px`, "--room-height": `${hall.height}px`,
              "--room-length": `${hall.length}px`, "--eye": `${hall.eye}px`,
            } as CSSProperties}>
              <div className={styles.floor} />
              <div className={styles.ceiling} />
              <div className={styles.leftWall} />
              <div className={styles.rightWall} />
              <div className={styles.endWall} />
              <div className={styles.entranceWall} />
              {exhibits.map(({ art, x, z }, index) => (
                <Link
                  key={art.slug}
                  className={styles.vitrine}
                  href={`/galeria/${art.slug}?desde=sala`}
                  prefetch={false}
                  aria-label={`Ver ${art.title}`}
                  style={{ transform: `translate3d(${x - 93}px, -105px, ${-z}px)` }}
                  onPointerEnter={event => { if (event.pointerType === "mouse") setSelected(index); }}
                  onFocus={() => setSelected(index)}
                  onClick={event => {
                    if (suppressClick.current) {
                      event.preventDefault();
                      suppressClick.current = false;
                      return;
                    }
                    if (!immersive && event.nativeEvent instanceof PointerEvent && event.nativeEvent.pointerType === "touch") {
                      event.preventDefault();
                      approach(index);
                      return;
                    }
                    saveView(camera.current);
                  }}
                >
                  <span aria-hidden="true" className={styles.vitrineSide} />
                  <span aria-hidden="true" className={styles.vitrineTop} />
                  <span className={styles.vitrineFront}>
                    <Image src={artworkImage(art.slug)} alt={art.alt} width={art.width} height={art.height} sizes="300px" draggable={false} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
          <div className={styles.panel}>
            <div className={styles.movement} aria-label="Controles de movimiento">
              {controls.map(({ key, icon, label }) => {
                const turn = immersive && (key === "left" || key === "right");
                const action = turn ? (key === "left" ? "turnLeft" : "turnRight") : key;
                return (
                <button key={key} type="button" data-direction={key}
                  aria-label={turn ? (key === "left" ? "Girar a la izquierda" : "Girar a la derecha") : label}
                  onPointerDown={event => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    pressed.current.add(action);
                  }}
                  onPointerUp={() => pressed.current.delete(action)}
                  onPointerCancel={() => pressed.current.delete(action)}
                  onLostPointerCapture={() => pressed.current.delete(action)}
                  onClick={event => {
                    if (event.detail !== 0) return;
                    const view = camera.current;
                    if (turn) {
                      destination.current = keepInside({ ...view, yaw: view.yaw + (key === "left" ? -22 : 22) });
                      return;
                    }
                    const angle = view.yaw * Math.PI / 180;
                    const forward = Number(key === "up") - Number(key === "down");
                    const sideways = Number(key === "right") - Number(key === "left");
                    destination.current = keepInside({
                      ...view,
                      x: view.x + (forward * Math.sin(angle) + sideways * Math.cos(angle)) * 100,
                      z: view.z + (forward * Math.cos(angle) - sideways * Math.sin(angle)) * 100,
                    });
                  }}
                >{turn ? (key === "left" ? "↶" : "↷") : icon}</button>
                );
              })}
              {immersive && <button type="button" data-direction="exit" aria-label="Salir de pantalla completa" onClick={toggleFullscreen}>×</button>}
            </div>
            <label className={styles.selector}>Acercarse a
              <select value={selected} onChange={event => approach(Number(event.target.value))}>
                {exhibits.map(({ art }, index) => <option key={art.slug} value={index}>{art.title}</option>)}
              </select>
            </label>
            <button type="button" onClick={() => approach(selected)}>Acercarme</button>
            <Link className={styles.button} href={`/galeria/${exhibits[selected].art.slug}?desde=sala`} prefetch={false}
              onClick={() => saveView(camera.current)}>Abrir obra</Link>
            <button type="button" onClick={() => { destination.current = entrance; setSelected(0); }}>Volver a la entrada</button>
          </div>
        </>
      ) : (
        <div className={styles.poster}>
          <Image src="/images/orbis/galeria/salon-preview.webp" alt="Salón con lucernario, pasillo central y vitrinas iluminadas" fill unoptimized preload />
          <button className={styles.enter} type="button" onClick={start}>Entrar al salón</button>
        </div>
      )}
    </main>
  );
}
