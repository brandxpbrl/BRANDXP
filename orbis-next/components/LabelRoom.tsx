"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { RieElongatedWave, RieToroidalOrb, ensureAudioAnalyser } from "./RieSensorMonitor";

function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type Track = { id: string; hidden: boolean; title: string; release: string; releaseId: string; seconds: number; hasCover: boolean; plays: number; likes: number; liked: boolean; monitor: { bpm: number | null; key?: string; channels: number; wave: number[]; sections: { start: number; label: string }[] }; comments: { author: string; body: string; date: string }[] };
type WavRequest = { id: string; name: string; email: string; tracks: string[]; created_at: string };
type ContactRequest = { id: string; name: string; email: string; purpose: string; message: string; created_at: string };
async function post(data: Record<string, unknown>) {
  const r = await fetch("/api/label", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const result = await r.json();
  if (!r.ok) throw Error(result.error || "No se pudo completar la acción");
}
export default function LabelRoom({ initialName, initialTracks, initialAdmin, configured }: { initialName: string; initialTracks: Track[] | null; initialAdmin: boolean; configured: boolean }) {
  const [name, setName] = useState(initialName);
  const [admin, setAdmin] = useState(initialAdmin);
  const [tracks, setTracks] = useState<Track[]>(initialTracks || []);
  const [error, setError] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState("");
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [commentTrack, setCommentTrack] = useState("");
  const [draft, setDraft] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [requests, setRequests] = useState<WavRequest[]>([]);
  const [contacts, setContacts] = useState<ContactRequest[]>([]);
  const audio = useRef<HTMLAudioElement>(null);
  const counted = useRef("");
  const autoplay = useRef(false);
  const releases = [...new Map(tracks.map(t => [t.releaseId, t.release])).entries()];
  const tanda1 = releases.filter(([id]) => /^RIE0\d+$/.test(id));
  const tanda2 = releases.filter(([id]) => id.startsWith("RIE_MNF") || id.startsWith("RIE_EP_"));
  const propuestas = releases.filter(([id]) => id.startsWith("RIEPROP-"));
  const visibleReleases = releases.filter(([id]) =>
    filter === "all" ||
    filter === id ||
    (filter === "tanda-1" && /^RIE0\d+$/.test(id)) ||
    (filter === "tanda-2" && (id.startsWith("RIE_MNF") || id.startsWith("RIE_EP_"))) ||
    (filter === "propuestas" && id.startsWith("RIEPROP-")) ||
    (filter === "singles" && id.startsWith("SINGLE-"))
  );
  const queueTracks = visibleReleases.flatMap(([id]) => tracks.filter(t => t.releaseId === id));
  const selected = tracks.find(t => t.id === active);
  const activeQueue = queueTracks.some(t => t.id === active) ? queueTracks : tracks;
  const activeIdx = activeQueue.findIndex(t => t.id === active);
  const prevTrack = activeIdx > 0 ? activeQueue[activeIdx - 1] : null;
  const nextTrack = activeIdx >= 0 && activeIdx + 1 < activeQueue.length ? activeQueue[activeIdx + 1] : null;
  const effectiveDuration = duration > 0 ? duration : selected?.seconds || 0;
  const currentSection = selected?.monitor.sections.filter(s => s.start <= position).at(-1)?.label;
  const top = [...tracks].sort((a, b) => b.plays - a.plays)[0];
  async function refresh() {
    const r = await fetch("/api/label", { cache: "no-store" });
    const data = await r.json();
    if (!r.ok) throw Error(data.error || "No se pudo cargar la sala");
    setName(data.name); setAdmin(!!data.admin); setTracks(data.tracks); setRequests(data.requests || []); setContacts(data.contacts || []);
  }
  useEffect(() => { if (!initialTracks || initialAdmin) refresh().catch(e => setError(e.message)); }, [initialTracks, initialAdmin]);
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    if (!active) {
      el.pause();
      el.removeAttribute("src");
      el.load();
      setPlaying(false);
      setPosition(0);
      setDuration(0);
      return;
    }
    const nextSrc = "/api/label/audio/" + active;
    if (el.getAttribute("src") !== nextSrc) {
      el.src = nextSrc;
      el.load();
    }
    if (autoplay.current) {
      autoplay.current = false;
      ensureAudioAnalyser(el);
      el.play().catch(() => setPlaying(false));
    }
  }, [active]);
  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = volume;
    audio.current.muted = muted;
  }, [volume, muted]);
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setExpanded(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const form = new FormData(e.currentTarget);
    try { await post({ action: "admin-login", name: form.get("name"), adminCode: form.get("adminCode") }); await refresh(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function shareRoom() {
    const url = new URL("/label-room", window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: "R.I.E. Label Room", url });
      else {
        await navigator.clipboard.writeText(url);
        setShareStatus("Enlace copiado.");
      }
    } catch (e) {
      if (!(e instanceof Error) || e.name !== "AbortError") setShareStatus(url);
    }
  }
  async function identify(form: HTMLFormElement) {
    if (name) return;
    await post({ action: "login", name: new FormData(form).get("name") });
  }
  async function action(kind: string, track: string, body?: string) {
    setError("");
    try { await post({ action: kind, track, body }); await refresh(); }
    catch (e) { setError((e as Error).message); }
  }
  function select(id: string) {
    const target = tracks.find(t => t.id === id);
    if (id === active && audio.current) {
      ensureAudioAnalyser(audio.current);
      if (audio.current.paused) audio.current.play().catch(() => setError("No se pudo reproducir el audio"));
      else audio.current.pause();
      return;
    }
    counted.current = ""; autoplay.current = true; setError(""); setPosition(0); setDuration(target?.seconds || 0); setActive(id);
  }
  function seekTo(sec: number) {
    const clamped = Math.max(0, Math.min(effectiveDuration, sec));
    setPosition(clamped);
    if (audio.current && active) {
      try { audio.current.currentTime = clamped; } catch {}
    }
  }
  function stepPrev() {
    if (position > 3) { seekTo(0); return; }
    if (prevTrack) select(prevTrack.id);
    else seekTo(0);
  }
  function stepNext() {
    if (nextTrack) select(nextTrack.id);
  }
  function closePlayer() {
    setExpanded(false);
    setActive("");
    setPlaying(false);
  }
  async function logout() {
    try { await post({ action: "logout" }); window.location.reload(); }
    catch (e) { setError((e as Error).message); }
  }
  async function visibility(t: Track) {
    if (!t.hidden && !window.confirm("¿Ocultar este track del catálogo público? Podrás restaurarlo desde Administración.")) return;
    try {
      await post({ action: t.hidden ? "restore" : "hide", track: t.id });
      if (active === t.id) closePlayer();
      await refresh();
    } catch (e) { setError((e as Error).message); }
  }
  function toggleChoice(id: string) {
    setSent(false);
    setChosen(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  }
  async function requestWav(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true); setSent(false);
    try {
      await identify(e.currentTarget);
      await post({ action: "request-wav", email, tracks: chosen });
      setChosen([]); setSent(true);
      await refresh();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function comment(e: FormEvent<HTMLFormElement>, track: string) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true); setError("");
    try {
      await identify(e.currentTarget);
      await post({ action: "comment", track, body: draft, publicComment: true });
      await refresh();
      setDraft("");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <main id="main" className="rie-room" lang="es">
    <div className="rie-wrap">
      <div className="rie-top"><div className="rie-brand"><img src="/label-art/rie-logo.webp" alt="R.I.E. — Resonance Interactive Evolution" />
        <span>R.I.E. / PROOF OF RESONANCE</span></div>
        <div className="rie-top-actions">
          <Link className="rie-buy" href="/rie-contact?purpose=buy-50-tracks" lang="en">BUY 50 TRACKS</Link>
          <button type="button" onClick={shareRoom}>Compartir sala</button>
        </div>
      </div>
      {shareStatus && <p role="status">{shareStatus}</p>}
      <section className="rie-hero">
        <div><p className="rie-kicker">R.I.E. LABEL ROOM</p><h1>Sala de escucha de R.I.E.</h1>
          <p>Explorá los EP de Resonance Interactive Evolution. Escuchá previews de música electrónica y seguí el sonido con el visualizador SensorField.</p></div>
        <div className="rie-field-art" aria-hidden="true"><img src="/label-art/field-hero.webp" alt="" /></div>
      </section>
      {error && <p role="alert" className="rie-error">{error}</p>}
      {name && <div className="rie-session"><span>{name}{admin ? " · Administración" : ""}</span><button onClick={logout}>Cerrar sesión</button></div>}
      {(admin || chosen.length > 0) &&
        <section className="rie-panel rie-login">
          <p className="rie-kicker">WAV REQUEST</p><h2>Solicitar tracks en WAV</h2>
          <p>Marcá «Quiero WAV» en los tracks que te interesen y enviá tu email. El equipo R.I.E. podrá contactarte para enviártelos.</p>
          <form onSubmit={requestWav}>
            {!name && <label>Nombre o sello<input name="name" required maxLength={80} autoComplete="name" /></label>}
            <label>Email de contacto<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254} /></label>
            <button disabled={busy || !configured || chosen.length === 0}>Enviar solicitud · {chosen.length} tracks</button>
          </form>
          {sent && <p role="status">Solicitud guardada. El equipo R.I.E. recibirá tu selección.</p>}
        </section>}
        {admin && <section className="rie-panel">
          <p className="rie-kicker">DEVELOPER · PRIVADO</p><h2>Solicitudes WAV</h2>
          {!requests.length && <p>Aún no hay solicitudes.</p>}
          {requests.map(r => <article key={r.id} className="rie-comments">
            <p><strong>{r.name}</strong> · <a href={"mailto:" + r.email}>{r.email}</a></p>
            <small>{new Date(r.created_at).toLocaleString()}</small>
            <ul>{r.tracks.map(id => <li key={id}>{tracks.find(t => t.id === id)?.title || id}</li>)}</ul>
          </article>)}
        </section>}
        {admin && <section className="rie-panel">
          <p className="rie-kicker">DEVELOPER · PRIVADO</p><h2>Contrataciones y labels</h2>
          {!contacts.length && <p>Aún no hay consultas.</p>}
          {contacts.map(c => <article key={c.id} className="rie-comments">
            <p><strong>{c.purpose} · {c.name}</strong></p>
            <a href={"mailto:" + c.email}>{c.email}</a>
            <p style={{whiteSpace:"pre-wrap"}}>{c.message}</p><small>{new Date(c.created_at).toLocaleString()}</small>
          </article>)}
        </section>}
        <div className="rie-stats">
          <article><small>CATÁLOGO</small><strong>{eps.length} EP · {tracks.length} tracks</strong></article>
          <article><small>MÁS ESCUCHADO</small><strong>{top && top.plays > 0 ? top.title : "Aún sin escuchas"}</strong></article>
          <article><small>ESCUCHAS REGISTRADAS</small><strong>{tracks.reduce((sum, t) => sum + t.plays, 0)}</strong></article>
        </div>
        <div className="rie-filter"><label>Explorar catálogo <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">Todos los lanzamientos</option>
          <option value="tanda-2">Tanda 02 · Cryogenic Resonance (UN DÍA MÁS)</option>
          <option value="tanda-1">Tanda 01 · Catálogo Base (RIE001–006)</option>
          <option value="propuestas">Archivo · Propuestas (Lab)</option>
          <option value="singles">Singles</option>
          {tanda2.length > 0 && <optgroup label="Tanda 02 · Cryogenic Resonance">{tanda2.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</optgroup>}
          {tanda1.length > 0 && <optgroup label="Tanda 01 · Catálogo Base">{tanda1.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</optgroup>}
          {propuestas.length > 0 && <optgroup label="Archivo · Propuestas">{propuestas.map(([id, title]) => <option key={id} value={id}>{title}</option>)}</optgroup>}
        </select></label></div>
        {filter === "singles" && !releases.some(([id]) => id.startsWith("SINGLE-")) && <p className="rie-panel">Todavía no hay singles incorporados a esta sala.</p>}
        {visibleReleases.map(([id, title]) => <section className="rie-release" key={id}>
          <div className="rie-release-heading">{tracks.find(t => t.releaseId === id)?.hasCover
            ? <img className="rie-cover-art" src={"/api/label/cover/" + id} alt={"Portada de " + title} />
            : <span className="rie-cover" style={{ "--hue": String([...id].reduce((n, c) => n + c.charCodeAt(0) * 7, 0) % 360) } as React.CSSProperties}>◉</span>}
            <div><p className="rie-kicker">{id} / {id.startsWith("SINGLE-") ? "SINGLE" : "EP"}</p><h2>{title}</h2></div></div>
          {tracks.filter(t => t.releaseId === id).map(t => <article key={t.id} className={"rie-track " + (active === t.id ? "selected" : "")}>
            <div className="rie-row"><button className="rie-play" onClick={() => select(t.id)} aria-label={(active === t.id && playing ? "Pausar " : "Reproducir ") + t.title}>
              {active === t.id && playing ? "Ⅱ" : "▶"}</button>
              <div className="rie-track-name"><small>{t.id} · {Math.floor(t.seconds / 60)}:{String(t.seconds % 60).padStart(2, "0")} PREVIEW</small><h3>{t.title}</h3></div>
              <div className="rie-actions"><span>{t.plays} escuchas</span><button aria-pressed={t.liked} disabled={!configured} onClick={() => action(t.liked ? "unlike" : "like", t.id)}>{t.liked ? "♥" : "♡"} {t.likes}</button>
                {!t.hidden && configured && <button aria-pressed={chosen.includes(t.id)} onClick={() => toggleChoice(t.id)}>{chosen.includes(t.id) ? "✓ WAV elegido" : "Quiero WAV"}</button>}
                <button onClick={() => { setCommentTrack(commentTrack === t.id ? "" : t.id); setDraft(""); }}>Comentarios {t.comments.length}</button>
                {admin && <button onClick={() => visibility(t)}>{t.hidden ? "Restaurar" : "Ocultar"}</button>}</div>
            </div>
            {commentTrack === t.id && <div className="rie-comments">
              {t.comments.map((c, i) => <p key={i}><b>{c.author}</b> · {c.body}</p>)}
              {configured && <form onSubmit={e => comment(e, t.id)}>
                <p>Tu nombre y tu comentario serán públicos.</p>
                {!name && <label>Nombre o alias<input name="name" required maxLength={80} autoComplete="nickname" /></label>}
                <label>Tu comentario<textarea value={draft} onChange={e => setDraft(e.target.value)} maxLength={1000} required /></label>
                <button disabled={busy}>Publicar comentario</button></form>}</div>}
          </article>)}
        </section>)}
        <audio
          ref={audio}
          preload="metadata"
          hidden
          onLoadedMetadata={e => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onPlay={() => { ensureAudioAnalyser(audio.current); setPlaying(true); }}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            if (autoNext && nextTrack) {
              counted.current = "";
              autoplay.current = true;
              setPosition(0);
              setDuration(nextTrack.seconds);
              setActive(nextTrack.id);
            } else {
              setPlaying(false);
            }
          }}
          onError={() => { if (active) setError("No se pudo cargar el preview"); }}
          onTimeUpdate={e => {
            setPosition(e.currentTarget.currentTime);
            if (configured && e.currentTarget.currentTime >= 10 && counted.current !== active && active) {
              counted.current = active;
              action("play", active);
            }
          }}
        />
        {selected && <div className="rie-player rie-player-elongated">
          <div className="rie-player-orb">
            <RieToroidalOrb
              audioRef={audio}
              wave={selected.monitor.wave}
              progress={effectiveDuration > 0 ? position / effectiveDuration : 0}
              playing={playing}
              trackKey={selected.id}
              compact
              onClick={() => setExpanded(true)}
              ariaLabel={`Expandir campo visual de ${selected.title}`}
            />
          </div>
          <div className="rie-monitor">
            <div className="rie-monitor-title">
              <span className="rie-monitor-brand">
                <img src="/label-art/rie-symbol.webp" alt="" />
                <small>R.I.E. / AUDIO MONITOR</small>
                <strong className="rie-active-title">{selected.title}</strong>
                <span className="rie-release-tag">{selected.release}</span>
              </span>
              <div className="rie-monitor-data">
                <span>BPM <b>{selected.monitor.bpm ?? "—"}</b></span>
                {selected.monitor.key && <span>Clave <b>{selected.monitor.key}</b></span>}
                <span>{currentSection ? "Sección" : "Canales"} <b>{currentSection || (selected.monitor.channels === 2 ? "Estéreo" : selected.monitor.channels || "—")}</b></span>
                <span><b>{fmtClock(position)}</b> / {fmtClock(effectiveDuration)}</span>
                <button type="button" className="rie-ctrl-btn rie-close-btn" onClick={closePlayer} aria-label="Cerrar reproductor" title="Cerrar">✕</button>
              </div>
            </div>
            <RieElongatedWave
              audioRef={audio}
              monitor={selected.monitor}
              duration={effectiveDuration}
              position={position}
              playing={playing}
              onSeek={seekTo}
            />
            <div className="rie-controls-row">
              <div className="rie-transport">
                <button type="button" className="rie-ctrl-btn" onClick={stepPrev} disabled={!prevTrack && position <= 3} aria-label="Track anterior" title={prevTrack ? `Anterior: ${prevTrack.title}` : "Reiniciar track"}>⏮</button>
                <button type="button" className="rie-ctrl-btn rie-ctrl-play" onClick={() => select(selected.id)} aria-label={playing ? "Pausar" : "Reproducir"}>{playing ? "Ⅱ" : "▶"}</button>
                <button type="button" className="rie-ctrl-btn" onClick={stepNext} disabled={!nextTrack} aria-label="Siguiente track" title={nextTrack ? `Siguiente: ${nextTrack.title}` : "Fin de la lista"}>⏭</button>
                <button type="button" className="rie-pill-btn" aria-pressed={autoNext} onClick={() => setAutoNext(v => !v)} title="Avanzar automáticamente al siguiente track">
                  AUTO {autoNext ? "ON" : "OFF"}
                </button>
              </div>
              <div className="rie-controls-right">
                <div className="rie-vol">
                  <button type="button" className="rie-ctrl-btn rie-vol-btn" onClick={() => setMuted(m => !m)} aria-label={muted || volume === 0 ? "Activar sonido" : "Silenciar"} title={muted ? "Activar sonido" : "Silenciar"}>
                    {muted || volume === 0 ? "🔇" : volume < 0.45 ? "🔉" : "🔊"}
                  </button>
                  <input
                    type="range"
                    className="rie-vol-slider"
                    min={0}
                    max={1}
                    step={0.02}
                    value={muted ? 0 : volume}
                    aria-label="Volumen"
                    onChange={e => {
                      const v = Number(e.target.value);
                      setVolume(v);
                      if (v > 0 && muted) setMuted(false);
                    }}
                  />
                </div>
                <button type="button" className="rie-pill-btn rie-expand-btn" onClick={() => setExpanded(true)} title="Ver campo toroidal en grande">
                  ◈ CAMPO
                </button>
              </div>
            </div>
          </div>
        </div>}
        {expanded && selected && <div className="rie-field-modal" role="dialog" aria-modal="true" aria-label={`Campo SensorField de ${selected.title}`} onClick={e => { if (e.target === e.currentTarget) setExpanded(false); }}>
          <div className="rie-field-modal-card">
            <div className="rie-field-modal-head">
              <span className="rie-monitor-brand"><img src="/label-art/rie-symbol.webp" alt="" /><small>R.I.E. / SENSORFIELD MONITOR</small></span>
              <button type="button" className="rie-ctrl-btn rie-close-btn" onClick={() => setExpanded(false)} aria-label="Cerrar vista expandida">✕</button>
            </div>
            <div className="rie-field-modal-stage">
              <RieToroidalOrb
                audioRef={audio}
                wave={selected.monitor.wave}
                progress={effectiveDuration > 0 ? position / effectiveDuration : 0}
                playing={playing}
                trackKey={selected.id}
                compact={false}
              />
            </div>
            <div className="rie-field-modal-meta">
              <div><strong>{selected.title}</strong><span>{selected.release} · BPM {selected.monitor.bpm ?? "—"}{selected.monitor.key ? ` · ${selected.monitor.key}` : ""}{currentSection ? ` · ${currentSection}` : ""}</span></div>
              <span><b>{fmtClock(position)}</b> / {fmtClock(effectiveDuration)}</span>
            </div>
            <RieElongatedWave
              audioRef={audio}
              monitor={selected.monitor}
              duration={effectiveDuration}
              position={position}
              playing={playing}
              onSeek={seekTo}
            />
            <div className="rie-controls-row">
              <div className="rie-transport">
                <button type="button" className="rie-ctrl-btn" onClick={stepPrev} disabled={!prevTrack && position <= 3} aria-label="Track anterior">⏮</button>
                <button type="button" className="rie-ctrl-btn rie-ctrl-play" onClick={() => select(selected.id)} aria-label={playing ? "Pausar" : "Reproducir"}>{playing ? "Ⅱ" : "▶"}</button>
                <button type="button" className="rie-ctrl-btn" onClick={stepNext} disabled={!nextTrack} aria-label="Siguiente track">⏭</button>
                <button type="button" className="rie-pill-btn" aria-pressed={autoNext} onClick={() => setAutoNext(v => !v)}>AUTO {autoNext ? "ON" : "OFF"}</button>
              </div>
              <button type="button" className="rie-pill-btn" onClick={() => setExpanded(false)}>Volver al dock</button>
            </div>
          </div>
        </div>}
      <p className="rie-foot">R.I.E. · Previews de 75 segundos</p>
      {!admin && configured && <details className="rie-login">
        <summary>Administración</summary>
        <form onSubmit={login}>
          <label>Nombre<input name="name" required maxLength={80} autoComplete="username" /></label>
          <label>Código de administración<input name="adminCode" type="password" required autoComplete="current-password" /></label>
          <button disabled={busy}>Abrir administración</button>
        </form>
      </details>}
    </div>
  </main>;
}
