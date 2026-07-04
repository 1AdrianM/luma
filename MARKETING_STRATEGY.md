# Luma — Marketing Strategy (v0.1 working session, 2026-07-04)

> Snapshot honesto de lo vendible hoy, posicionamiento, channels, pricing y los gaps
> que bloquean un launch público. Para desglosezar y ejecutar más tarde.

---

## 1. Lo que puedes vender HOY (sin mentir)

**Luma v0.1 — "Local Semantic Search for Image Libraries"**

- Buscador semántico 100% offline para colecciones de imágenes locales.
- Detección de duplicados visuales con trash soft-delete.
- Library management con source cards.
- UI Pro-Explorer (densidad, no Pinterest).

**Pitch de 10 segundos:**
> *"Spotlight para imágenes, excepto que entiende qué hay en la foto, no solo el nombre
> del archivo. Y nada sale de tu disco."*

---

## 2. Lo que NO debes prometer todavía

- OCR (en camino — Bloque 4.2)
- Video semantic search (Phase 3)
- Álbumes semánticos (idea en `dev-thoughts.md`)
- Sync / multi-device
- Mobile

Cualquier landing page o tweet que mencione estos items es una mentira que te va a costar
confianza cuando alguien instale y no lo encuentre. **Vende lo que funciona el 85% de las
queries now.**

---

## 3. Posicionamiento real (no aspiracional)

| Competidor        | Lo que hace                | Ventaja de Luma                    |
|-------------------|----------------------------|------------------------------------|
| macOS Spotlight   | Filenames only             | Semántica real                      |
| Everything (Win)  | Filenames + instantáneo    | Semántica                           |
| Adobe Bridge      | Gestión + thumbnails       | Sin suscripción, semántica          |
| Google Photos     | Cloud, fuerza cuenta       | Local-first, privado                |
| Apple Photos      | Ecosistema cerrado         | Cross-platform                      |
| Mylio             | Sync + suscripción         | One-time pricing posible            |
| Eagle             | Asset mgmt para diseñadores| Semántica (no tienen)               |

**Espacio real:** *"Privacidad por arquitectura + semántica real + desktop pro"*.
Nadie ocupa ese espacio hoy con un producto terminado.

---

## 4. Audiencias prioritarias (en orden de conversión)

1. **Fotógrafos con librerías grandes (>50k imágenes)** — odian Adobe, no quieren cloud,
   quieren encontrar rápido sin taggear manualmente. **Mercado primario.**
2. **Profesionales privados** — abogados, médicos, periodistas con docs/imágenes
   sensibles. El "local-first" es la pitch, no feature.
3. **Data hoarders / r/DataHoarder** — compran herramientas raras que respetan sus
   datos. Comunidad pequeña pero evangeliza.
4. **Designers con asset libraries** — ya usan Eagle; tú ofreces semántica que Eagle
   no tiene.

> No persigas enterprise todavía. Enterprise necesita compliance, SSO, audit logs —
> esto no es Luma v1.

---

## 5. Pricing — recomendación

**NO suscripción. One-time.** Es coherente con "local-first, sin cloud":

- **Personal:** $39 one-time, 1 device, todas las features actuales.
- **Pro:** $79 one-time, multi-device (cuando sync exista), early access a OCR/video.
- **Free:** 14-day trial full, o 1 folder hasta 1k imágenes.

Evita el "Free con watermark" — está pasado de moda y grita consumer. Trial limpio es
más honesto.

> Cuando sync/multi-device exista (Phase 2), ahí sí se puede meter una suscripción
> opcional para "cloud sync service" (literalmente pagar el servidor). Pero el core
> siempre one-time.

---

## 6. Canales

### 6.1 Ya mismo (esta semana)
- **Landing minimalista** — una página, tres cosas: hero screenshot del Abyss Pro UI en
  acción, "Local-first semantic search", waitlist email. Nada más. Carrd/GitBook en
  1 hora.
- **r/SideProject, r/DataHoarder, r/photography** — un post honesto: *"built this
  because Spotlight sucks for images, here's a 30-sec demo"*. Redditors odian marketing
  real, aman building-in-public.
- **Hacker News (Show HN)** — en el momento que tenga OCR + un demo gif sólido. HN
  castiga "marketing AI", premia "I built this because X". Tu story real es:
  *filenames son el error del OS, yo arreglo el OS.*

### 6.2 En 1 mes
- **Demo gif/video** — 15 segundos, screen record: pick folder → search "beach sunset"
  → resultados aparecen. Esto vende más que 10 párrafos.
- **IndieHackers + ProductHunt** — coordinar cuando tengas OCR done. PH premia
  "local-first privacy" en 2026.
- **YouTube creators de photography** — canal tipo *The Photographic Eye* o similares.
  Cold email con lifetime license a cambio de review honesta. Fotógrafos odian Adobe
  y buscan alternativas.

### 6.3 NO hagas todavía
- Twitter ads / Facebook ads — queman dinero sin demo sólido.
- Conference talks — prematuro.
- Affiliate programs — necesitas más pulido y onboarding.

---

## 7. Honest take — qué falta antes de primer launch público

1. **OCR (Bloque 4.2)** — sin esto no puedes vender a quien busca texto en
   screenshots/memes/docs. Non-negotiable para v1 pública.
2. **Onboarding dentro de la app** — hoy el primer run es opaco. Necesitas una
   *"cripción guía: pick folder → te indexo → prueba este query"*. Sin esto la primera
   impresión es "no hace nada".
3. **Settings / preferences** — aunque sea mínimo: carpeta trash, modelo (CLIP vs
   SigLIP futuro), clear cache. Sin settings parece juguete.
4. **Installer real** — `node tools/scripts/build.js` existe pero probablemente no se
   ha probado end-to-end en Win/Mac. Es lo que descarga la gente. Crítico.
5. **Un nombre de "compañía"** — Luma ya está tomado por ~5 productos (incluido el de
   flows AI). Necesitas `luma.io` o renombrar antes de launch público. *Esta es una
   decisión de branding que afecta todo el marketing.* Resuélvela antes de cualquier
   landing.

---

## 8. Plan de esta semana (si yo fuera tú)

1. Decidir el nombre final (Luma vs rename). Es un veto a todo lo demás.
2. Landing waitlist de 1 página, asumiendo el nombre.
3. Un gif de 15s del search flow.
4. Postear en r/SideProject y r/DataHoarder con story building-in-public real.
5. **NO** Product Hunt todavía — espera OCR.

---

## 9. Métricas que importan (no vanity)

- **Waitlist signups** demo > tweets.
- **Demos descargados que llegan a indexar 1 folder** (activation).
- **Queries que un usuario hace en su primera sesión** (magic moment).

> Ignora followers, likes. Cuenta activation.

---

## 10. Clarificaciones de producto desde el ángulo de marketing

- **El "magic moment" es:** pick folder → search "playa" → respuestas correctas en
  menos de 3 segundos. Todo lo que no sirva a ese momento es ruido.
- **El "no-feature" que más vende:** *"nada sale de tu disco"*. No es una feature, es
  la arquitectura. Pero en marketing es el hook principal.
- **No digas "AI":** dips "semantic search" o "natural language search". "AI" está
  quemado en 2026; "semantic" aún es técnico y respetable.
- **El GIF importa más que la web:** invierte tiempo en que el screen record tenga 15
  segundos perfectos. Es lo que se va a compartir.

---

## Estado actual del código respecto al launch (referencia rápida)

| Componente                          | Estado        | Bloque launch?      |
|------------------------------------|---------------|---------------------|
| Buscador semántico (CLIP+Qdrant)    | ✅ funcional  | v1 pública          |
| Folder picker + streaming index     | ✅ funcional  | v1 pública          |
| Thumbnail cache                     | ✅ funcional  | v1 pública          |
| Folder Watcher (live index)         | ✅ funcional  | v1 pública          |
| Duplicate Finder + trash            | ✅ funcional  | v1 pública          |
| Abyss Pro Workspace UI              | ✅ funcional  | v1 pública          |
| OCR Enrichment                      | 🟡 en curso   | v1 pública (veto) |
| Video Semantic Search               | ⏳ Phase 3    | v2                  |
| Semantic Albums                     | ⏳ idea       | v2                  |
| Cross-device sync                   | ⏳ idea       | v2                  |
| Onboarding guiado dentro de la app  | ❌ pendiente | v1 pública (veto) |
| Settings/preferences panel          | ❌ pendiente | v1 pública          |
| Installer Win/Mac end-to-end        | ❌ sin probar | v1 pública (veto) |
| Decisión de branding (Luma vs rename) | ⏳ pendiente | pre-landing (veto) |

> Fuente de estado técnico: `PROJECT_STATUS.md`, `DEVLOG.md`, commits al
> `2026-07-04T18:30 AST` (HEAD `3cd9d5c`).