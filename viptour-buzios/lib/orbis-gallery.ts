const existingArtworks = [
  {
    slug: "the-nested-threshold",
    title: "The Nested Threshold",
    alt: "Círculo de trayectorias azules y puntos luminosos, rodeado de anillos multicolores; un pequeño remolino ocupa el centro oscuro.",
    curation: "Every ring proposes a boundary, yet the eye keeps travelling inward. Difference emerges as a passage through layers.",
    description: "Cada anillo marca un umbral, pero la mirada sigue hacia adentro: la diferencia aparece al atravesar capas.",
    width: 900,
    height: 1600,
  },
  {
    slug: "the-lattice-of-relation",
    title: "The Lattice of Relation",
    alt: "Gran esfera de líneas cian que se cruzan, con puntos brillantes en su contorno, sobre fondo violeta oscuro.",
    curation: "A sphere takes shape through crossings rather than a solid surface. Its architecture is the accumulation of relations.",
    description: "La esfera se define por cruces de líneas: su arquitectura surge de las relaciones entre ellas.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-folded-gate",
    title: "The Folded Gate",
    alt: "Filamentos claros forman un rectángulo plegado alrededor de un rombo negro central.",
    curation: "The opening is made by the folds that surround it. Absence becomes the most precise shape in the composition.",
    description: "Los pliegues construyen la abertura; el vacío central termina siendo la forma más definida.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-luminous-absence",
    title: "The Luminous Absence",
    alt: "Óvalo negro vertical rodeado por halos concéntricos en turquesa, verde y azul.",
    curation: "Light gathers at the edge of an absence. The threshold is visible because its centre remains open.",
    description: "La luz se concentra en el borde del vacío; el umbral se vuelve visible gracias a ese centro abierto.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-orbit-of-becoming",
    title: "The Orbit of Becoming",
    alt: "Lazos finos y multicolores se superponen alrededor de un núcleo pequeño y oscuro.",
    curation: "Repeated paths never settle into a single contour. Their overlap suggests a form still becoming.",
    description: "Los recorridos repetidos no fijan un contorno único: su superposición sugiere una forma en formación.",
    width: 900,
    height: 1600,
  },
  {
    slug: "the-first-aperture",
    title: "The First Aperture",
    alt: "Pequeño anillo luminoso amarillo y azul, con trazos curvos que giran alrededor de un centro negro; ocupa poco espacio del lienzo.",
    curation: "A modest opening holds the surrounding darkness in tension. Emergence begins at a concentrated edge.",
    description: "Una abertura pequeña pone en tensión la oscuridad que la rodea; todo comienza en un borde concentrado.",
    width: 900,
    height: 1600,
  },
  {
    slug: "the-unsettled-perimeter",
    title: "The Unsettled Perimeter",
    alt: "Círculo de segmentos angulares azulados; líneas rojizas y amarillas atraviesan su interior oscuro.",
    curation: "The perimeter is present but never fully closed. Scattered lines test where the boundary might belong.",
    description: "El perímetro existe sin cerrarse por completo; las líneas dispersas ponen a prueba su límite.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-inward-current-i",
    title: "The Inward Current I",
    alt: "Corona densa de líneas turquesa y curvas exteriores; trazos rojizos giran hacia una abertura central irregular.",
    curation: "An outer weave draws attention toward a restless centre. The image holds structure and motion in the same gesture.",
    description: "La trama exterior conduce la mirada a un centro inquieto; estructura y movimiento conviven.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-inward-current-ii",
    title: "The Inward Current II",
    alt: "Repite el motivo de corona y giro interior de la pieza anterior, con una variación sutil en la disposición de los trazos.",
    curation: "A near repetition makes difference harder to locate and more compelling to seek. The threshold lies between two close states.",
    description: "La cercanía con la obra anterior invita a buscar diferencias pequeñas: el umbral está entre dos estados próximos.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-open-architecture-i",
    title: "The Open Architecture I",
    alt: "Anillo amplio de líneas trianguladas azules, con una gran abertura central irregular y pocos trazos cálidos aislados.",
    curation: "The network defines an opening without filling it. What emerges is the space the structure leaves free.",
    description: "La red delimita sin ocupar el centro; lo que emerge es el espacio que la estructura deja libre.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-open-architecture-ii",
    title: "The Open Architecture II",
    alt: "Otra configuración muy cercana del anillo azul y el centro oscuro, con pequeñas variaciones en los segmentos del borde.",
    curation: "A slight change in the weave alters the reading of the same aperture. Structure becomes an event rather than a fixed outline.",
    description: "Un leve cambio en la trama modifica cómo se lee la misma abertura; la estructura se percibe como algo cambiante.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-open-architecture-iii",
    title: "The Open Architecture III",
    alt: "Anillo azul casi gemelo de los anteriores, sobre fondo oscuro; las diferencias se concentran en la trama fina.",
    curation: "Near sameness asks for slower looking. Difference appears here as a quiet adjustment within a shared form.",
    description: "La gran semejanza pide mirar despacio: la diferencia aparece como un ajuste discreto de una forma compartida.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-point-of-departure",
    title: "The Point of Departure",
    alt: "Anillo azul de centro abierto; una pequeña figura radial rojiza destaca a la derecha del vacío.",
    curation: "A warm mark interrupts the cool network. One small departure changes the balance of the whole field.",
    description: "Una marca cálida interrumpe la red azul; ese pequeño desvío cambia el equilibrio de la imagen.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-widening-breach",
    title: "The Widening Breach",
    alt: "Corona azul más abierta y fragmentada hacia la derecha, junto a una figura rojiza y trazos tenues dispersos.",
    curation: "The boundary loosens and the opening extends outward. Emergence is felt as a change in the edge itself.",
    description: "El borde se afloja y la abertura se expande; la emergencia se percibe como una transformación del límite.",
    width: 1600,
    height: 1600,
  },
  {
    slug: "the-jeweled-core",
    title: "The Jeweled Core",
    alt: "Forma ornamental dorada y violeta, con motivos circulares repetidos y una esfera luminosa en el centro.",
    curation: "Nested ornaments lead toward a luminous core. The work gives emergence the character of a chamber built around light.",
    description: "Los ornamentos concéntricos conducen al núcleo luminoso: la aparición toma la forma de una cámara construida alrededor de la luz.",
    width: 1600,
    height: 1600,
  },
] as const;

export type Collection = "simuladores" | "manual" | "otras";

export const collections = {
  simuladores: { title: "Obras de simulador", description: "Piezas creadas con los simuladores del artista." },
  manual: { title: "Arte manual", description: "Obras de Felipe Vallejo López, creadas manualmente en Canva, sin IA." },
  otras: { title: "Otras obras", description: "" },
} satisfies Record<Collection, { title: string; description: string }>;

export type Artwork = {
  slug: string;
  title: string;
  alt: string;
  description: string;
  curation?: string;
  width: number;
  height: number;
  collection: Collection;
  detailFormat?: "jpg" | "webp";
  simulator?: { mode?: string; source?: string; width: number; height: number };
};

const manualArtworks: Artwork[] = [
  {
    slug: "the-blue-triad", title: "The Blue Triad", collection: "manual", detailFormat: "jpg",
    width: 1280, height: 565,
    alt: "Tres motivos geométricos negros entrelazados sobre un fondo que va del celeste al azul profundo.",
    description: "Tres núcleos oscuros se repiten en una trama que atraviesa el degradado azul.",
  },
  {
    slug: "the-broken-ascent", title: "The Broken Ascent", collection: "manual", detailFormat: "webp",
    width: 3200, height: 3200,
    alt: "Estructuras angulares de piedra oscura y dorada con figuras diminutas en un interior blanco.",
    description: "Los tramos suspendidos y las figuras pequeñas convierten la subida en un recorrido interrumpido.",
  },
  {
    slug: "the-constellation-of-memory", title: "The Constellation of Memory", collection: "manual", detailFormat: "webp",
    width: 3200, height: 3200,
    alt: "Figuras dispersas bajo un anillo oscuro, entre redes blancas y doradas.",
    description: "Las figuras ocupan distintos puntos de una red luminosa, bajo un anillo que reúne la mirada.",
  },
  {
    slug: "the-king-of-the-dark", title: "The King of the Dark", collection: "manual", detailFormat: "webp",
    width: 3200, height: 3200,
    alt: "Figura encapuchada de rostro oscuro, enmarcada por un halo dorado y columnas de luz.",
    description: "El halo dorado y las columnas iluminan el espacio alrededor de una figura cuyo rostro queda en sombra.",
  },
  {
    slug: "the-repeated-mesh", title: "The Repeated Mesh", collection: "manual", detailFormat: "webp",
    width: 3200, height: 2940,
    alt: "Cuatro bloques de líneas geométricas negras repetidas, separados por espacios blancos.",
    description: "La repetición forma cuatro campos densos. Los espacios blancos marcan las pausas entre ellos.",
  },
  {
    slug: "the-shadowed-triad", title: "The Shadowed Triad", collection: "manual", detailFormat: "webp",
    width: 3200, height: 2133,
    alt: "Motivos espejados casi negros que se distinguen por pequeños reflejos plateados.",
    description: "Los reflejos revelan poco a poco el ritmo de las formas que se repiten en la oscuridad.",
  },
  {
    slug: "the-sky-of-images", title: "The Sky of Images", collection: "manual", detailFormat: "webp",
    width: 3200, height: 3200,
    alt: "Una figura camina entre cuadros suspendidos de retratos, animales y paisajes bajo un cielo azul.",
    description: "Los cuadros flotantes abren un camino entre las nubes y guían a una figura hacia el fondo.",
  },
];

const removedFromExhibition = new Set([
  "the-lattice-of-relation",
  "the-first-aperture",
  "the-inward-current-i",
  "the-open-architecture-i",
  "the-open-architecture-ii",
  "the-open-architecture-iii",
  "the-point-of-departure",
  "the-widening-breach",
  "the-shadowed-triad",
]);

const newArtworks: Artwork[] = [
  {
    slug: "the-oblique-threshold", title: "The Oblique Threshold", collection: "simuladores", detailFormat: "webp",
    width: 2160, height: 3840,
    simulator: { mode: "HYBRID", source: "RADIAL_SPOKES", width: 2160, height: 3840 },
    alt: "Contorno cuadrangular inclinado, tejido con líneas de colores sobre un fondo violeta oscuro.",
    description: "Filamentos de distintos colores dibujan un umbral inclinado. La trama se espesa en las esquinas y deja despejado el centro.",
  },
  {
    slug: "the-woven-eclipse", title: "The Woven Eclipse", collection: "simuladores", detailFormat: "webp",
    width: 3840, height: 3840,
    simulator: { mode: "KERR_500X", source: "RADIAL_SPOKES", width: 3840, height: 3840 },
    alt: "Anillo de filamentos marfil que giran alrededor de un disco oscuro sobre fondo violeta.",
    description: "Las líneas se cruzan en abanicos y forman un anillo luminoso alrededor de un centro oscuro.",
  },
  {
    slug: "the-unbound-current", title: "The Unbound Current", collection: "simuladores", detailFormat: "webp",
    width: 4096, height: 4096,
    simulator: { mode: "STATIC", source: "CLOUD", width: 12000, height: 12000 },
    alt: "Nube asimétrica de filamentos cian, magenta y grises sobre fondo casi negro.",
    description: "Dos corrientes de color se cruzan en una nube de filamentos. Los trazos quedan sueltos en los bordes y sugieren la dirección del movimiento.",
  },
  {
    slug: "the-seventh-pulse", title: "The Seventh Pulse", collection: "simuladores",
    width: 1000, height: 1000,
    simulator: { width: 1000, height: 1000 },
    alt: "Anillos naranjas y violetas muy pequeños en el centro de un campo magenta.",
    description: "Un pulso concéntrico ocupa apenas el centro de la imagen. Su resplandor se desvanece en un campo magenta.",
  },
  {
    slug: "the-radiant-interval", title: "The Radiant Interval", collection: "otras",
    width: 1000, height: 1000,
    alt: "Anillos concéntricos de amarillo intenso, violeta y azul alrededor de un centro rosado.",
    description: "Las bandas amarillas y violetas se estrechan hacia los bordes. Su repetición hace que el centro parezca expandirse.",
  },
];

export const artworks: Artwork[] = [
  ...existingArtworks.map((art): Artwork => ({
    ...art,
    collection: art.slug === "the-jeweled-core" ? "otras" : "simuladores",
  })),
  ...manualArtworks,
  ...newArtworks,
].filter(art => !removedFromExhibition.has(art.slug));

export function originalArtworkImage(art: Artwork) {
  return `/images/orbis/galeria/originales/${art.slug}.${art.detailFormat ?? "png"}`;
}

export function artworkImage(slug: string) {
  return `/images/orbis/galeria/${slug}.webp`;
}
