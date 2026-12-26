# Countelle Trilingual Round 1 — Architecture, Contracts & Implementation Plan

> Prepared in Phase 1 (2026-12-16) from baseline `origin/main` (`0653bac`) for Phase 2 implementation (Claude), Phase 3 QA review (Antigravity), and Phase 4 deploy.
> Authoritative spec: `/Users/hemrmicloud.com/.orca/bots/countelle/memory/trilingual-r1.md`.
> Standing rules honored: `capsule-brief.md`, `capsule-fixes-r2.md`, `above-fold-r1.md`, `christmas-tree-r3.md`.

---

## 1. Current Codebase Recon & Fold Baseline

### 1.1 How FR/ES Are Built Today
| Layer | File(s) | Current Behavior & Gaps |
| --- | --- | --- |
| Route registry | `src/data/routes.json` | 56 sitemap paths across 3 buckets: `enOnlyRoutes` (38, currently includes `christmasTree`, `valentineLoveNotes`, `loveNotesLibrary`), `trilingualRoutes` (4 groups: `home`, `valentines`, `christmas`, `newYear`), `singleLocaleRoutes` (6: FR/ES `holidays2027`, `ponts/puentes2027`, `privacy`). |
| i18n helpers | `src/lib/i18n.ts` | Exports `Locale = 'en' \| 'fr' \| 'es'`, `TRILINGUAL_ROUTES`, `SITEMAP_PATHS`, `getHreflangLinks(group)`, and `LOCALE_COPY[locale]` (nav, footer, countdown labels, date/week formatters). `getHreflangLinks` ALREADY emits symmetric `en` / `fr` / `es` / `x-default → en` for any key in `TRILINGUAL_ROUTES`. |
| Existing `/fr/` & `/es/` pages | `src/pages/fr/*`, `src/pages/es/*` | 7 FR pages (`/fr/`, `/fr/noel/`, `/fr/saint-valentin/`, `/fr/jour-de-lan/`, `/fr/jours-feries-2027/`, `/fr/ponts-2027/`, `/fr/confidentialite/`) and 7 matching ES pages. All hand-authored Astro pages. |
| Header & language switcher | `src/layouts/BaseLayout.astro` | **Gap 1:** `switchTargets` (lines 141–155) hardcodes the 4 existing trilingual group names (`home`, `valentines`, `christmas`, `newYear`) instead of checking `routeGroup in TRILINGUAL_ROUTES`. **Gap 2:** `/christmas-tree/`, `/valentine-love-notes/`, and `/14-days-of-love-notes/` currently pass `hideLangSwitcher={true}`. **Gap 3:** `<footer>` `Français & Español` column (lines 345–361) must list all 6 new FR/ES routes because `validate-site.mjs:507` requires every sitemap URL to appear in every page's footer. |
| Sitemap & `llms.txt` | `src/pages/sitemap.xml.ts`, `src/data/sitemapLastmod.ts`, `src/data/llmsDirectory.ts` | `sitemap.xml.ts` renders `SITEMAP_PATHS` and throws if any path lacks a `SITEMAP_LASTMOD` entry. `tests/countdown.test.ts:279-290` enforces exact 1:1 parity across `SITEMAP_PATHS`, `SITEMAP_LASTMOD`, and `LLMS_SECTIONS`. |
| Site validator | `scripts/validate-site.mjs` | Enforces: `<title>` ≤ 70 decoded chars (`.htmlvalidate.json` ≤ 75), meta description ≤ 160 chars, unique `<title>` and `<h1>`, `og:image` starts with `https://countelle.com/og/` (1200×630), zero AdSense/GA4, symmetric hreflang, footer coverage of all sitemap paths, `© <year> Countelle` spacing, `seo-baseline.json` (55 routes: exact title/desc/h1/h2s), and `COMMERCIAL_WORD_RE`. |
| `COMMERCIAL_WORD_RE` & per-language rules | `scripts/validate-site.mjs:99-100, 608-619, 788-793` | `COMMERCIAL_WORD_RE` ALREADY checks EN/FR/ES words: `/\b(buy\|shop\|…\|gift\|gifts\|…\|achats?\|acheter\|cadeaux?\|soldes?\|magasins?\|tiendas?\|comprar\|regalos?\|ofertas?\|descuentos?)\b/i`. Currently only EN `/valentine-love-notes/` and `/14-days-of-love-notes/` are in `COMMERCIAL_EXEMPT_PAGES`. Christmas source files cannot hardcode `2026`; countdown sources cannot hardcode `70` or `19` days; `/es/dia-de-san-valentin/` must mention `Día del Amor y la Amistad`. |

**Critical `COMMERCIAL_WORD_RE` implication:**
- All **6** capsule creator + 14-day library routes (`en/fr/es`) MUST be added to `COMMERCIAL_EXEMPT_PAGES` (they contain Free vs. Full Unlock pricing tables and coupons/bons/vales).
- The **3** Christmas tree pages (`/christmas-tree/`, `/fr/sapin-de-noel-texte/`, `/es/arbol-de-navidad-texto/`) remain **non-exempt** (matching EN today). Static `<main>` copy (including the default pre-rendered SVG preset, descriptions, captions, FAQ, and countdown CTA strips) MUST NOT contain `gift(s)`, `cadeau(x)`, or `regalo(s)`. Use `présent(s)`/`paquet(s)`/`boîte(s)` in FR static copy and `obsequio(s)`/`caja(s)`/`detalle(s)` in ES static copy, and filter `STATIC_EXCLUDED_WORD = /\b(gifts?|cadeaux?|regalos?)\b/i` when listing static sample lines (matching `christmas-tree/index.astro:21`).

### 1.2 Hero Structure & Current Above-the-Fold Measurements (`0653bac`)
All 3 homepages (`/`, `/fr/`, `/es/`) share the same vertical stack inside `<main class="shell">`:
`<h1>` → `<p class="lead">` → `<FestiveOrnament variant="auto" />` → `<Countdown mode="next" locale={...} />` → `<p class="countdown-context-note">` → (EN: `<h2>Popular Holiday Countdowns</h2>` + `.card-grid`; FR/ES: `<section><div class="card-grid">` before first `<h2>`).
Note that in December (`data-festive="christmas"`), `BaseLayout.astro` also renders `.string-lights` (44 px tall) above `<main>`, which is the worst-case vertical offset of the year.

Measured in headless Chromium (`playwright-core`, `dist/` built at `0653bac`, December Christmas mode — worst case):

| Route | Viewport | Header bottom | `<h1>` (top–bottom) | `.lead` bottom | Countdown (top–bottom) | Context note / CTA bottom | Free below countdown | `<main>` words |
| --- | --- | ---: | --- | ---: | --- | ---: | ---: | ---: |
| `/` | 1440×900 | 61 | 137–235 | 334 | 398–659 | note 723 | +241 px | 514 |
| `/` | 1366×768 | 61 | 137–235 | 334 | 398–659 | note 723 | +109 px | 514 |
| `/` | **390×844** | 91 | 167–235 | 421 | **485–897** | note 1058 | **-53 px (overflows!)** | 514 |
| `/fr/` | 1440×900 | 61 | 137–235 | 305 | 369–630 | note 694 | +270 px | 419 |
| `/fr/` | 1366×768 | 61 | 137–235 | 305 | 369–630 | note 694 | +138 px | 419 |
| `/fr/` | **390×844** | 91 | 167–269 (3 lines) | 426 | **490–902** | note 1063 | **-58 px (overflows!)** | 419 |
| `/es/` | 1440×900 | 61 | 137–235 | 305 | 369–630 | note 694 | +270 px | 425 |
| `/es/` | 1366×768 | 61 | 137–235 | 305 | 369–630 | note 694 | +138 px | 425 |
| `/es/` | **390×844** | 91 | 167–269 (3 lines) | 426 | **490–927** | note 1089 | **-83 px (overflows!)** | 425 |
| `/christmas/` *(has `.fold-hero`)* | 1440×900 | 61 | 125–174 | 240 | 280–511 | cta **608** | +389 px | 902 |
| `/christmas/` *(has `.fold-hero`)* | 390×844 | 91 | 152–211 | 310 | 348–680 | cta **737** | +164 px | 902 |
| `/valentines-day/` *(has `.fold-hero`)* | 1440×900 | 61 | 81–130 | 196 | 234–461 | cta **558** | +439 px | 776 |
| `/valentines-day/` *(has `.fold-hero`)* | 390×844 | 91 | 108–167 | 266 | 302–630 | cta **687** | +214 px | 776 |
| `/fr/noel/` | 1440×900 | 61 | 137–186 | 285 | 349–610 | — | +290 px | 627 |
| `/fr/noel/` | **390×844** | 91 | 167–235 | 392 | **456–868** | — | **-24 px (overflows!)** | 627 |
| `/es/navidad/` | 1440×900 | 61 | 137–186 | 285 | 349–610 | — | +290 px | 647 |
| `/es/navidad/` | **390×844** | 91 | 167–235 | 392 | **456–893** | — | **-49 px (overflows!)** | 647 |
| `/fr/saint-valentin/` | 1440×900 | 61 | 93–142 | 212 | 274–531 | — | +369 px | 707 |
| `/fr/saint-valentin/` | 390×844 | 91 | 123–191 | 319 | 381–789 | — | +55 px | 707 |
| `/es/dia-de-san-valentin/` | 1440×900 | 61 | 93–142 | 212 | 274–531 | — | +369 px | 724 |
| `/es/dia-de-san-valentin/` | 390×844 | 91 | 123–191 | 319 | 381–814 | — | +30 px | 724 |

**Key takeaway:** Without `.fold-hero` tightening, `/`, `/fr/`, `/es/`, `/fr/noel/`, and `/es/navidad/` ALREADY overflow 844 px on mobile before adding any CTA. Applying `.fold-hero` to all 4 FR/ES countdown pages and `.fold-hero.fold-hero--home` to all 3 homepages brings every countdown + CTA cleanly above the fold (and clears mobile browser bottom toolbars). Also note homepage word counts (`514`, `419`, `425`) have generous headroom below the `validate-site.mjs` cap of `650` words.

---

## 2. Parametrizing Pages & Components by `lang`

### 2.1 Minimal-Duplication Component Architecture
Each tool/library becomes ONE parametrized Astro component + 3 thin (~5–8 line) route wrappers (`en`, `fr`, `es`), eliminating template duplication while keeping clean localized URLs and static prerendering:

| Feature | Shared Component / Script | Thin Route Wrappers (`lang`) | Dictionary Module |
| --- | --- | --- | --- |
| Text Christmas Tree | `src/components/ChristmasTreePage.astro` + `src/lib/christmasTree/client.ts` | `src/pages/christmas-tree/index.astro` (`en`), `src/pages/fr/sapin-de-noel-texte/index.astro` (`fr`), `src/pages/es/arbol-de-navidad-texto/index.astro` (`es`) | `src/lib/christmasTree/i18n.ts` (`TREE_UI`) + `src/lib/christmasTree/presets.ts` (`TREE_PRESETS`) |
| Love Notes Creator | `src/components/CapsuleCreatorPage.astro` + `src/lib/capsule/creatorClient.ts` | `src/pages/valentine-love-notes/index.astro` (`en`), `src/pages/fr/capsule-mots-doux-saint-valentin/index.astro` (`fr`), `src/pages/es/capsula-mensajes-san-valentin/index.astro` (`es`) | `src/lib/capsule/creatorI18n.ts` (`CAPSULE_CREATOR_UI`) + `src/lib/capsule/presets.ts` (`CAPSULE_PRESETS`) |
| 14-Day Notes Library | `src/components/LoveNotesLibraryPage.astro` | `src/pages/14-days-of-love-notes/index.astro` (`en`), `src/pages/fr/14-jours-de-mots-doux/index.astro` (`fr`), `src/pages/es/14-dias-de-mensajes-de-amor/index.astro` (`es`) | `src/lib/capsule/libraryI18n.ts` (`CAPSULE_LIBRARY_UI`) + `src/lib/capsule/presets.ts` |
| Dynamic `/c/*` Pages | `functions/_shared/capsulePage.ts` + `public/capsule/capsule-app.js` + `public/capsule/capsule-lib.js` | `functions/c/[slug]/index.ts`, `functions/c/[slug]/manage.ts` (locale read from D1 `row.locale`) | `public/capsule/capsule-i18n.js` (`CAPSULE_RUNTIME_UI`, shared by Functions SSR & browser runtime — single source of truth, zero duplication) |
| Homepage Dual-Tool Group | `src/components/HomeToolsCta.astro` | Imported by `src/pages/index.astro`, `src/pages/fr/index.astro`, `src/pages/es/index.astro` | `src/lib/homeToolsI18n.ts` (`HOME_TOOLS_UI`) |
| Countdown CTA Strip | `src/components/FoldCtaStrip.astro` | Used on `/fr/noel/`, `/es/navidad/`, `/fr/saint-valentin/`, `/es/dia-de-san-valentin/` (EN `/christmas/` and `/valentines-day/` may also reuse or keep byte-identical markup) | `src/lib/foldCtaI18n.ts` (`FOLD_CTA_UI`) |

**Zero-regression rule for EN routes:** When extracting `ChristmasTreePage.astro`, `CapsuleCreatorPage.astro`, and `LoveNotesLibraryPage.astro`, EN `<title>`, `<meta name="description">`, `<h1>`, `<h2>` list, element IDs, and copy MUST remain identical to `tests/fixtures/seo-baseline.json` (for `/valentine-love-notes/` and `/14-days-of-love-notes/`) and `tests/christmas-tree-page.test.ts` (for `/christmas-tree/`, except the intentional `To`/`From` personalize inputs, `Share on WhatsApp`, `?tree=` FAQ accuracy, and `countelle.com` watermark upgrades).

### 2.2 Dictionary Schema & Anti-Untranslated-English Test Contract
Every dictionary exports a `Record<Locale, T>` where TypeScript enforces structural parity across `en`, `fr`, and `es`. Additionally, a dedicated test suite **`tests/i18n-completeness.test.ts`** enforces at CI time:

1. **Key & array-length parity:** Recursively walk every dictionary (`TREE_UI`, `TREE_PRESETS`, `CAPSULE_CREATOR_UI`, `CAPSULE_LIBRARY_UI`, `CAPSULE_PRESETS`, `CAPSULE_RUNTIME_UI`, `HOME_TOOLS_UI`, `FOLD_CTA_UI`):
   - `Object.keys(dict.fr)` and `Object.keys(dict.es)` equal `Object.keys(dict.en)` at every depth.
   - Array lengths match (e.g., 6 tree presets × 9 lines × 3 presents; 4 capsule categories × 14 notes + 7-day + 3-day sets; FAQs).
   - No empty or whitespace-only string values (except intentional blank lines in the `custom` tree preset).
2. **No untranslated EN copy:** For every leaf string (and template function tested with sample args like `(3, '9.99', 'Alex')`), assert `frVal !== enVal` and `esVal !== enVal` UNLESS the value is in an explicit, audited proper-noun/format allowlist:
   - Shared allowlist: `Countelle`, `WhatsApp`, `SMS`, `Spotify`, `YouTube`, `Creem`, `PIN`, `PNG`, `PDF`, `A4`, `EN`, `FR`, `ES`, `countelle.com`, `https://open.spotify.com/…`, `1080 × 1440`, `2027`, `♥`, `♥` / emoji-only tokens.
   - Per-locale minimal cognate allowlist (audited, never hides phrases): e.g. `fr: ['Date', 'Minutes', 'Mode', 'Contact', 'Dates']`, `es: ['No', 'Normal']` — zero multi-word English phrases permitted.
3. **Built-HTML leak scan on all 6 new FR/ES pages + `/c/*` SSR for `fr`/`es`:** Assert none of these English UI strings appear in visible text or placeholders:
   `Download Poster`, `Copy Shareable Link`, `Warm Wishes`, `For My Partner`, `Family & Home`, `Holiday Humor`, `Random Preset`, `Quick personalize`, `Create Your Own`, `Step 1`, `Step 2`, `Step 3`, `Step 4`, `Full Unlock`, `Auto-Fill`, `Copy note`, `Love Notes Ideas and Examples`, `Sealed envelope`, `Open my love notes`, `1-Click Copy All`, `Email Backup to Myself`, `Save all changes`, `Make one back for them`, `Generate Free Capsule Link`, `Preview envelopes`, `Warmest Holiday Wishes`.
4. **Capsule 3/7-day localized wording guard (`src/lib/capsule/presets.ts`):**
   - `FOURTEEN_DAY_WORDING_BY_LOCALE`:
     - `en`: `/fourteen|14 (?:days|notes)|two weeks|halfway|seven more/i`
     - `fr`: `/quatorze|14 (?:jours|mots|notes)|deux semaines|mi-parcours|à moitié|sept autres/i`
     - `es`: `/catorce|14 (?:días|mensajes|notas)|dos semanas|a mitad|mitad del camino|siete más/i`
   - Asserted on every 3-day and 7-day preset in all 3 locales.

### 2.3 Canonical Metadata for the 6 New FR/ES Pages (Verified ≤ 70 / ≤ 160 chars)

| Route | `<title>` (len ≤ 70) | `<meta name="description">` (len ≤ 160) | `<h1>` | Primary Schema |
| --- | --- | --- | --- | --- |
| `/fr/sapin-de-noel-texte/` | `Générateur de Sapin de Noël Texte — Affiche Gratuite` (52) | `Créez un sapin de Noël lumineux avec 9 courtes lignes. Choisissez un modèle ou écrivez vos vœux, puis téléchargez l’affiche PNG ou partagez le lien.` (148) | `Générateur de Sapin de Noël Texte` | `WebApplication` + `FAQPage` + `BreadcrumbList` |
| `/es/arbol-de-navidad-texto/` | `Generador de Árbol de Navidad de Texto — Póster Gratis` (54) | `Convierte 9 frases cortas en un árbol de Navidad luminoso. Elige una plantilla o escribe tus deseos, descarga el póster PNG o comparte el enlace.` (145) | `Generador de Árbol de Navidad de Texto` | `WebApplication` + `FAQPage` + `BreadcrumbList` |
| `/fr/capsule-mots-doux-saint-valentin/` | `Capsule de Mots Doux — Saint-Valentin 2027 (En ligne, sans impression)` (70) | `Créez une capsule de 3, 7 ou 14 mots doux pour la Saint-Valentin 2027, en ligne et sans impression. Une enveloppe se débloque chaque jour jusqu’au 14 février.` (158) | `Capsule de Mots Doux — Saint-Valentin 2027 (En ligne, sans impression)` | `WebApplication` + `FAQPage` + `BreadcrumbList` |
| `/es/capsula-mensajes-san-valentin/` | `Cápsula de Mensajes de Amor — San Valentín 2027 (Online, sin imprimir)` (70) | `Crea una cápsula de 3, 7 o 14 mensajes de amor para San Valentín 2027 online y sin imprimir. Un sobre digital se abre cada día hasta el 14 de febrero.` (150) | `Cápsula de Mensajes de Amor — San Valentín 2027 (Online, sin imprimir)` | `WebApplication` + `FAQPage` + `BreadcrumbList` |
| `/fr/14-jours-de-mots-doux/` | `14 Jours de Mots Doux — Saint-Valentin 2027 (56 Modèles)` (56) | `56 idées de mots doux pour la Saint-Valentin 2027 : romantiques, drôles, à distance et bons pour un rendez-vous. Copiez ou chargez dans votre capsule.` (150) | `14 Jours de Mots Doux pour la Saint-Valentin 2027` | `Article` + `FAQPage` + `BreadcrumbList` |
| `/es/14-dias-de-mensajes-de-amor/` | `14 Días de Mensajes de Amor — San Valentín 2027 (56 Ideas)` (58) | `56 mensajes de amor listos para San Valentín 2027: románticos, divertidos, a distancia y vales para citas. Copia cualquiera o cárgalos en tu cápsula.` (149) | `14 Días de Mensajes de Amor para San Valentín 2027` | `Article` + `FAQPage` + `BreadcrumbList` |

---

## 3. Tree Model Change (`to`, `from`, `lang`), Personalization & Poster Layout

### 3.1 Data Model & Backward-Compatible Wire Format (`src/lib/christmasTree/model.ts`, `hash.ts`)

```ts
export const LIMITS = {
  title: 40,
  subtitle: 48,
  line: 50,
  present: 14,
  to: 24,
  from: 24,
} as const;

export interface TreeState {
  preset: PresetKey;
  lang: Locale;         // 'en' | 'fr' | 'es'; defaults to 'en'
  to: string;           // optional recipient (plain text, <= 24 graphemes)
  from: string;         // optional sender (plain text, <= 24 graphemes)
  title: string;
  subtitle: string;     // base subtitle (NOT overwritten by To!)
  lines: string[];      // length 9
  presents: string[];   // length 3
  order: LineOrder;
}
```

**Wire JSON (`WireTreeV1`) — additive, 100% backward-compatible:**
```ts
interface WireTreeV1 {
  v: 1;
  p: string;
  t: string;
  s: string;
  l: string[];
  g: string[];
  o: 'length' | 'keep';
  to?: string;    // omitted when ''
  from?: string;  // omitted when ''
  lang?: Locale;  // omitted when 'en'
}
```
- **Decoding old links** (e.g. `tests/fixtures/christmas-tree-legacy-v1.json` from `8cd6cd0`, `f30891f`, `0653bac`): missing `to`, `from`, `lang` decode cleanly to `to: ''`, `from: ''`, `lang: 'en'`. Any unknown `lang` coerces to `'en'`.
- **Encoding new links**: `to` and `from` are emitted only when non-empty; `lang` is emitted when `'fr' | 'es'` (or always — omitting `'en'` keeps EN links shorter, and decoder defaults missing `lang` to `'en'`). `MAX_ENCODED_LENGTH` remains `8192`.
- **URL reading**: Add `readTreeLocation(search: string, hash: string)` in `hash.ts`:
  - Checks `?tree=<payload>` in `search` first, then falls back to `#tree=<payload>` in `hash`.
  - Keep `readTreeHash(hash)` exported for backward compatibility.
  - Only `?tree=` or `#tree=` triggers `'invalid'` notice on decode failure; unrelated query/hash params (`?utm_source=...`, `#faq-heading`) return `{ status: 'none' }` silently.

### 3.2 Merging `To` / `From` with Existing EN Quick Personalize
Previously (`0653bac`), EN had one `#xt-name` ("Quick personalize") field that mutated `#xt-subtitle` into `For {Name} · Merry Christmas 2026`. Now:
1. Replace the single `#xt-name` input at the top of the editor with a clean 2-field optional **Personalize** row:
   - `#xt-to` (Recipient): EN `To (optional)` (`e.g. Mom, Sarah, or Alex`) | FR `Destinataire` (`ex. Maman, Sarah ou Alex`) | ES `Para (Destinatario)` (`p. ej. Mamá, Sara o Alex`).
   - `#xt-from` (Sender): EN `From (optional)` (`e.g. Alex`) | FR `De la part de` (`ex. Alex`) | ES `De parte de (Firma)` (`p. ej. Alex`).
   - Note: Deliberately omit English `(To)`/`(From)` parentheticals on FR/ES labels so zero English tokens leak onto FR/ES pages.
2. **Do NOT mutate `state.subtitle` when typing `To`!** Instead, keep `state.to` and `state.subtitle` separate so switching presets never loses `To` or `From`, and the user can still freely edit `Subtitle`.
3. **Prefix sanitization**:
   - `cleanRecipient(raw)`: `cleanText(raw, 200)` → strip leading `/^(?:for|pour|para)\s+/i` → `cleanText(..., LIMITS.to)`.
   - `cleanSender(raw)`: `cleanText(raw, 200)` → strip leading `/^(?:from\s+|de la part d['’]\s*|de la part de\s+|de parte de\s+)/i` → `cleanText(..., LIMITS.from)`.
4. **Pure formatting helpers (used identically by SVG preview, Canvas PNG, and OG renderer)**:
   - `formatDisplaySubtitle(to: string, subtitle: string, lang: Locale): string`:
     - If `!to`: return `subtitle`.
     - Prefix map: `en: 'For'`, `fr: 'Pour'`, `es: 'Para'`.
     - If `subtitle`: return `${prefix} ${to} · ${subtitle}`.
     - Else: return `${prefix} ${to}`.
   - `formatSignature(from: string, lang: Locale): string`:
     - If `!from`:
       - `en`: `Warmest Holiday Wishes`
       - `fr`: `Meilleurs vœux de Noël`
       - `es`: `Con los mejores deseos`
     - If `from`:
       - `en`: `— From ${from} —`
       - `es`: `— De parte de ${from} —`
       - `fr`: apply French elision rule (§3.3).

### 3.3 French Elision Rule (`— De la part de / d'{From} —`)
```ts
const FR_ASPIRATE_H_FIRST_WORDS = new Set([
  'henri', 'henriette', 'henry', 'hermann', 'hilda', 'huguette',
  'hamza', 'hassan', 'hatim', 'hicham', 'houda',
]); // Note: Hugo, Hélène, Hector, Hervé, Honoré, Hortense, Hubert, Hannah, Hadrien ARE h muet -> d'

export function shouldElideFrenchDe(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  // Semi-vowel Y + vowel (Yann, Yanis, Yohan, Youssef, Yasmine) -> "de Yann"; Y + consonant (Yves, Yvette) -> "d'Yves"
  if (/^[yÿ][aeiouyàâäæéèêëîïôöœùûü]/i.test(trimmed)) return false;
  const firstWord = trimmed.split(/[\s'-]+/)[0]!.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const firstBase = firstWord[0] ?? '';
  if (firstBase === 'h') return !FR_ASPIRATE_H_FIRST_WORDS.has(firstWord);
  // Vowels including ligatures æ / œ
  return /^[aeiouy]/.test(firstBase) || /^[æœ]/i.test(trimmed);
}
```
- Uses straight apostrophe `'` to match acceptance criterion literally: `— De la part d'Alex —`.
- Verified examples:
  - `Alex` → `— De la part d'Alex —`
  - `Élodie` → `— De la part d'Élodie —`
  - `Hélène` / `Hugo` → `— De la part d'Hélène —` / `— De la part d'Hugo —`
  - `Yves` → `— De la part d'Yves —`
  - `Marie` / `Lucas` / `Henri` / `Yann` → `— De la part de Marie —` / `— De la part de Henri —` / `— De la part de Yann —`.

### 3.4 Poster Geometry Update (`layout.ts`, `scene.ts`)
Keep `POSTER_WIDTH = 1080`, `POSTER_HEIGHT = 1440`. Adjust bottom zone so the signature sits prominently under the gift boxes and `countelle.com` becomes a light bottom-edge watermark:
- Lift `GROUND_Y` from `1300` → `1276` (middle present top `1276 - 158 = 1118` still cleanly overlaps trunk `1060..1144` by 26 px; snow ellipse `cy = 1282, ry = 32` ends at `1314`).
- Add `FontRole` `'signature'`: `{ style: 'italic', weight: 600, family: SERIF }`, `SIGNATURE_FONT = { max: 40, min: 22, width: 920 }`.
- **Signature primitive**: `x = CENTER_X (540)`, `y = 1358`, text = `fitText(formatSignature(state.from, state.lang), 920, measure, 'signature', SIGNATURE_FONT)`, fill = warm gold linear gradient `xt-sig-gold` (`[0, '#fff2c6'], [0.5, '#f0cf73'], [1, '#d4a23a']`, coords `[0, 1326, 0, 1366]`), soft glow `{ color: 'rgba(240,200,100,0.32)', blur: 10 }`.
- **Brand watermark primitive**: `x = CENTER_X (540)`, `y = 1412` (54 poster px below signature ≈ 21–22 px on ~440 px web preview, matching the 18–24 px spec), `size = 26` (~11 px on web preview, matching 11–12 px spec), `role = 'brand'`, `text = 'countelle.com'` (changed from `'countelle.com/christmas-tree'`), `fill = 'rgba(244,228,182,0.42)'` (low-contrast translucent gold/off-white).
- Subtitle primitive uses `formatDisplaySubtitle(state.to, state.subtitle, state.lang)` fitted with `SUBTITLE_FONT` (`max: 38, min: 20, width: 900`).
- Expose `signature: { text, size, width }` on `Scene` for unit tests.

### 3.5 Native FR & ES Tree Presets (5 + Custom per locale)
- **FR (`/fr/sapin-de-noel-texte/`)**:
  1. `warm` — **`Vœux Chaleureux`** (default): title `Joyeux Noël ${year}`, subtitle `Paix, douceur et lumière`, lines: `Joie` / `Paix` / `Chocolat chaud` / `Moments précieux` / `Douceur et chaleur` / `Merci pour cette belle année` / `Des rires autour de la table` / `Des souvenirs à garder tout l'hiver` / `Que ces fêtes soient douces et lumineuses`, presents: `Tendresse` · `Santé` · `Retrouvailles`.
  2. `partner` — **`Pour Mon Amour`** (title `Mon plus beau trésor, c'est toi`, subtitle `Joyeux Noël, mon amour`, 9 romantic French lines, presents `Dîner à deux` · `Escapade` · `Toujours`).
  3. `family` — **`En Famille`** (title `Réunis pour les fêtes`, subtitle `Reconnaissants d'être ensemble`, 9 cozy family lines, presents `Famille` · `Traditions` · `Souvenirs`).
  4. `humor` — **`Humour de Noël`** (title `Survivre à décembre`, subtitle `Carburant : chocolat chaud et siestes`, 9 witty French holiday lines — raclette, bûche, plaids, hors bureau, 8 heures de sommeil — presents `Sieste` · `Restes` · `Zéro stress`).
  5. `newyear` — **`Cap sur 2027`** (title `Cap sur 2027`, subtitle `Tout ce que je te souhaite`, 9 hopeful 2027 lines, presents `Chance` · `Sérénité` · `Grands projets`).
  6. `custom` — **`Personnalisé`** (blank 9 lines + 3 presents, title `Mon sapin de Noël`, subtitle `Joyeux Noël ${year}`).
- **ES (`/es/arbol-de-navidad-texto/`)**:
  1. `warm` — **`Buenos Deseos`** (default): title `Feliz Navidad ${year}`, subtitle `Paz, alegría y mucho amor`, lines: `Paz` / `Amor` / `Chocolate caliente` / `Noches en familia` / `Risas en la mesa` / `Gracias por este gran año` / `Salud, calma y buenas noticias` / `Que no falten los abrazos este invierno` / `Que la magia de la Navidad ilumine tu hogar`, presents: `Abrazos` · `Salud` · `Tiempo Juntos`.
  2. `partner` — **`Para Mi Pareja`** (title `Mi mejor presente eres tú`, subtitle `Feliz Navidad, mi amor`, 9 natural Spanish romantic lines, presents `Cita especial` · `Escapada` · `Siempre`).
  3. `family` — **`En Familia`** (title `Hogar en Navidad`, subtitle `Agradecidos por nuestra familia`, 9 warm family lines, presents `Familia` · `Tradiciones` · `Recuerdos`).
  4. `humor` — **`Humor Navideño`** (title `Sobreviviendo a diciembre`, subtitle `A base de chocolate y espíritu festivo`, 9 natural Spanish humor lines — siesta, turrón/galletas, sin planes, calcetines gruesos, recalentado, 8 horas de sueño — presents `Siesta` · `Recalentado` · `Cero estrés`).
  5. `newyear` — **`Bienvenido 2027`** (title `Bienvenido 2027`, subtitle `Todo lo que deseo para ti`, 9 hopeful 2027 lines, presents `Buena suerte` · `Calma` · `Grandes logros`).
  6. `custom` — **`Personalizado`** (blank 9 lines + 3 presents, title `Mi árbol de Navidad`, subtitle `Feliz Navidad ${year}`).

---

## 4. Dynamic OG Image (`/api/og/christmas-tree`) & `?tree=` Share Flow

### 4.1 Why `?tree=` & Share Link Migration
HTTP browsers and social link scrapers (WhatsApp, iMessage, X/Twitter, Facebook, LinkedIn, Telegram, Discord, Slack) **never send `#hash` fragments** to the server. To serve a personalized `og:image` preview card when a user shares a tree:
- **Share links now emit `?tree=<base64url>`**: `buildShareUrl(origin, path, state)` returns `${origin}${path}?tree=${enc.value}` (e.g. `https://countelle.com/fr/sapin-de-noel-texte/?tree=...`).
- **Full backward compatibility**: Client `readTreeLocation(location.search, location.hash)` reads `?tree=` first and falls back to `#tree=`, so every existing `#tree=` link keeps opening full-screen identically.
- **WhatsApp share button**: Add a `Share on WhatsApp` / `Partager sur WhatsApp` / `Compartir en WhatsApp` button (pure `https://wa.me/?text=...` link/open, no `fetch()`) alongside `Download Poster (PNG)`, `Copy Shareable Link`, and conditional native `Share…`.
- **Privacy FAQ accuracy**: Update the tree page FAQ ("Where is my text saved?") to state accurately that your tree lives inside the link itself, is **never saved in any database**, and is only decoded transiently in memory to render the social preview image when shared.

### 4.2 `?tree=` HTML Meta Rewriting & `noindex, nofollow` Enforcement
Use **3 targeted Cloudflare Pages Functions** (NOT a global `_middleware.ts`, so the other 59 static pages and all `/_astro/*` assets stay zero-invocation CDN hits):
- `functions/christmas-tree/index.ts` → `handleTreePageRequest(ctx, 'en')`
- `functions/fr/sapin-de-noel-texte/index.ts` → `handleTreePageRequest(ctx, 'fr')`
- `functions/es/arbol-de-navidad-texto/index.ts` → `handleTreePageRequest(ctx, 'es')`
- Shared helper: `functions/_shared/treePageMeta.ts`:
  1. If `!url.searchParams.has('tree')`: immediately `return ctx.next()` (static HTML untouched, indexable, canonical intact).
  2. If `url.searchParams.has('tree')`:
     - Fetch static page via `const upstream = await ctx.next()`.
     - Clone headers and ALWAYS set `X-Robots-Tag: noindex, nofollow`.
     - Run Cloudflare's native zero-dep `HTMLRewriter`:
       - Inject `<meta name="robots" content="noindex, nofollow">` in `<head>`.
       - Remove `<link rel="canonical">` (avoids conflicting `noindex` + canonical signals).
       - If `decodeTree(payload)` succeeds:
         - Rewrite `meta[property="og:url"]` `content` to exact `${SITE_ORIGIN}${pathname}?tree=${payload}` (**critical**: if left pointing to bare `/christmas-tree/`, Facebook/WhatsApp follow `og:url` and ignore our dynamic `og:image`!).
         - Rewrite `meta[property="og:image"]` and `meta[name="twitter:image"]` `content` to `${SITE_ORIGIN}/api/og/christmas-tree?tree=${payload}` (1200×630).
         - Rewrite `meta[property="og:title"]`, `meta[name="twitter:title"]`, and `<title>` with escaped personalized title (e.g. `${title} · ${signature} | Countelle`), and `meta[property="og:image:alt"]` with `scene.label`.
       - If `decodeTree(payload)` fails: remove `og:url`, keep `noindex, nofollow` (header + meta), and leave static `/og/og-christmas.png`.

**Critical `public/robots.txt` update:**
`public/robots.txt` currently has `Disallow: /api/`. Crawlers that honor `robots.txt` (Twitterbot, Slackbot, Applebot) will refuse to fetch `/api/og/christmas-tree` unless explicitly allowed. Update every `Disallow: /api/` block in `public/robots.txt` to:
```txt
Allow: /api/og/
Disallow: /api/
```
(Under RFC 9309 longest-match precedence, `/api/og/` is crawlable for social cards while `/api/capsules`, `/api/checkout`, `/api/webhooks` stay disallowed.) Also return `X-Robots-Tag: noindex, nofollow` on `/api/og/christmas-tree` PNG responses so search engines don't index user-generated OG PNGs.

### 4.3 Rendering `/api/og/christmas-tree` on Cloudflare Pages Functions
- **Endpoint**: `GET /api/og/christmas-tree?tree=<base64url>` (`functions/api/og/christmas-tree.ts`).
- **Recommended renderer**: **`@resvg/resvg-wasm` ONLY (direct SVG → PNG, NO Satori)**.
  - **Why skip Satori?** We ALREADY own `buildScene()` + `renderSvgString()` in pure TypeScript. Satori only converts HTML/JSX → SVG, adds ~400 KB of Yoga WASM + cold-start CPU, and still cannot draw our custom tree SVG (curved bands, bells, stars, dashed light arcs, presents with bows) without duplicating it. Passing our own `1200×630` SVG directly to `resvg-wasm` gives single-source-of-truth parity with web SVG and Canvas PNG at lower bundle size and latency.
- **`1200×630` OG SVG composition (`src/lib/christmasTree/ogScene.ts`)**:
  - Full-bleed `1200×630` emerald-night background (`#0d2b26 → #071917`) + deterministic stars/snow.
  - **Left showcase (`430×574`, centered at `x=250, y=315`)**: embedded scaled `<g transform="translate(35, 28) scale(0.398)">` of our exact `buildScene(state, estimateMeasure)` tree poster (star, 9 crown lines, fairy lights, presents, signature, watermark) with a subtle gold border (`rgba(240,207,115,0.35)`).
  - **Right editorial panel (`x=500..1150`, centered at `cx=825`)** — ensures crisp readability even in ~300 px mobile WhatsApp/iMessage thumbnails:
    - Gold serif Title (`state.title`, auto-fitted `max 56px, min 28px`, width `600px`).
    - Warm cream italic Subtitle (`formatDisplaySubtitle(state.to, state.subtitle, state.lang)`, e.g. `For Sarah · Wishing you warmth, peace & joy`, auto-fitted `max 28px, min 18px`).
    - Subtle decorative gold divider line + star accent.
    - Prominent centered warm-gold italic Signature (`formatSignature(state.from, state.lang)`: `— From Alex —` / `— De la part d'Alex —` / `— De parte de Alex —` or default wish, auto-fitted `max 38px, min 22px`).
    - Low-contrast translucent bottom watermark `countelle.com` centered ~22 px below the signature (`16px` in 1200×630 space, `rgba(244,228,182,0.45)`).
  - **CPU-safe SVG mode (`ogMode: true`)**: omits CSS `filter: drop-shadow(...)` (software Gaussian blur in resvg is expensive) and substitutes a lightweight low-opacity outer `<circle>` glow on lights/star, cutting rasterization CPU time by ~5–8×.
- **Fonts**:
  - Bundle 2 subsetted Latin + Latin-Extended (ASCII + full FR/ES diacritics `àâæçéèêëîïôœùûüÿáéíóúüñ¡¿—·‘’`) `.ttf` files (e.g. `Playfair Display` Bold/Italic + `Inter` SemiBold/Bold, ~35–45 KB each, ~90–120 KB total) in `public/fonts/og/`.
  - Load once per isolate via `env.ASSETS.fetch(new URL('/fonts/og/...', request.url))` and cache the `Uint8Array[]` in module scope — costs **0 KB** of Worker script bundle!
- **Caching**:
  - Check `caches.default.match(cacheKey)` first (keyed by canonical `https://countelle.com/api/og/christmas-tree?tree=<payload>`).
  - On valid render: return `200 image/png`, `Cache-Control: public, max-age=86400, s-maxage=604800, immutable`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, and `ctx.waitUntil(caches.default.put(cacheKey, res.clone()))`.
  - Reject payloads > `MAX_ENCODED_LENGTH` or invalid decode immediately (no WASM invoked!) → serve static fallback.

### 4.4 OG Risks & Fallback Plan
| Risk | Severity | Mitigation & Fallback |
| --- | --- | --- |
| **Cloudflare Workers Free 10 ms CPU limit (Error 1102)** during `resvg-wasm` cold-start init + 1200×630 rasterization | **High** | 1. Strip `filter: drop-shadow()` in OG SVG (`ogMode: true`) and cache WASM instance + font buffers in module scope + `caches.default` edge cache.<br>2. Measure cold/warm CPU in Phase 2 (`wrangler pages dev`) and verify Countelle's Cloudflare Workers plan (Free vs. Paid $5/mo, which gives 30 s CPU).<br>3. **Mandatory graceful fallback:** Wrap WASM init/render in `try/catch`; on ANY error or invalid payload, return `env.ASSETS.fetch('/og/og-christmas.png')` with `200 image/png`, `Cache-Control: public, max-age=300`, `X-OG-Fallback: 1` (never 500 to social crawlers). If production Free-tier CPU limit is hit consistently, either enable Workers Paid or switch rasterizer to a zero-WASM pure-TS bitmap fallback in a follow-up. |
| **Worker bundle size limit** (3 MiB compressed on Free, 10 MiB on Paid) | **Medium** | `@resvg/resvg-wasm` alone (no Satori/Yoga) is ~2.4 MB raw / ~1.0 MB gzipped. Storing subsetted TTFs in `public/fonts/og/` (fetched via `env.ASSETS`) keeps total Pages Functions bundle ~1.1 MiB compressed (< 40% of Free limit). Verify exact size with `npx wrangler pages functions build`. |
| **Non-Latin glyphs (CJK / emoji)** in user-entered OG text | **Low** | Subsetted Latin+Latin-Ext TTF covers 100% of EN/FR/ES (`éèêëàâçîïôœùûüÿñáíóú¡¿—·`). Strip unsupported emoji variation selectors or replace unrenderable emoji in OG text if needed so tofu boxes don't appear; document that Canvas PNG on the user's device renders full system CJK/emoji. |
| **`robots.txt` blocking `/api/og/`** | **High** | Add `Allow: /api/og/` above `Disallow: /api/` in `public/robots.txt` and keep `X-Robots-Tag: noindex, nofollow` on `/api/og/christmas-tree`. |

---

## 5. D1 Migration `0003_add_capsule_locale.sql`, API & Multilingual `/c/*`

### 5.1 Migration (`migrations/0003_add_capsule_locale.sql`)
`0001_create_capsules.sql` and `0002_pin_attempts.sql` are already applied. Next migration is `0003_add_capsule_locale.sql` (verified on SQLite/D1 via `node:sqlite`):
```sql
-- Persist the capsule's authoring language ('en' | 'fr' | 'es') so /c/:slug and /c/:slug/manage
-- render in that locale. Pre-existing rows backfill to 'en'.
ALTER TABLE capsules ADD COLUMN locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'fr', 'es'));
```
- **Phase 4 rollout order (mandatory):** Apply `npx wrangler d1 migrations apply countelle-capsules --remote` **before** (or atomically ahead of) deploying the updated Pages Functions so no live request hits an unmigrated `locale` column.

### 5.2 API & Type Changes
- `src/lib/capsule/types.ts`:
  - `export type CapsuleLocale = 'en' | 'fr' | 'es';` (`CAPSULE_LOCALES = ['en', 'fr', 'es'] as const`).
  - Add `locale: CapsuleLocale` to `CapsuleRow`, `CreateCapsuleResponse`, `GetCapsuleResponse`, `UpdateCapsuleResponse`.
  - Add optional `locale?: CapsuleLocale` to `CreateCapsuleRequest`.
- `functions/_shared/capsule.ts`:
  - Add `parseLocale(raw: unknown): CapsuleLocale` — returns `'en'` when `undefined | null | ''`, validates `'en' | 'fr' | 'es'`, else throws `badRequest('locale must be en, fr, or es', 'locale')`.
  - Add `normalizeLocale(raw: unknown): CapsuleLocale` — safe read helper (`raw === 'fr' || raw === 'es' ? raw : 'en'`).
- `functions/api/capsules/index.ts` (`POST /api/capsules`):
  - Parse `const locale = parseLocale(body.locale)`.
  - Include `locale` in `INSERT INTO capsules (..., locale) VALUES (..., ?)` and in `201` JSON response.
  - Existing callers omitting `locale` keep working identically (`'en'`).
- `functions/api/capsules/[slug].ts` (`GET` & `PATCH`):
  - `baseView()` includes `locale: normalizeLocale(row.locale)`.
  - `PATCH` preserves `row.locale` and returns `locale` in `UpdateCapsuleResponse`.
- `functions/api/checkout.ts` & `functions/api/webhooks/creem.ts`:
  - No breaking changes! `success_url` stays `https://countelle.com/c/${row.slug}/manage?paid=1` (which automatically renders in `row.locale`). Creem webhook multi-app isolation (`metadata.app === "countelle"` + `product_id === env.CREEM_PRODUCT_ID`) stays untouched.

### 5.3 Multilingual `/c/[slug]` & `/c/[slug]/manage` Rendering
- `functions/c/[slug]/index.ts`: passes `normalizeLocale(row.locale)` to `renderRecipientPage(row.slug, locale)`. On 404, derives locale from `Accept-Language` header (`fr` / `es` / fallback `en`) for `renderMissingPage(locale)`.
- `functions/c/[slug]/manage.ts`: passes `normalizeLocale(row.locale)` to `renderManagePage(row.slug, locale)`.
- `functions/_shared/capsulePage.ts`:
  - Imports `CAPSULE_RUNTIME_UI` from `../../public/capsule/capsule-i18n.js`.
  - Sets `<html lang="${locale}">` and `<body data-page="..." data-slug="..." data-locale="${locale}" data-theme="classic-cream">`.
  - Localizes `<title>`, skip link, header countdown link (`/valentines-day/`, `/fr/saint-valentin/`, `/es/dia-de-san-valentin/`), footer privacy link (`/privacy/`, `/fr/confidentialite/`, `/es/privacidad/`), PIN gate, Valentine countdown label, manage auth/keys/unlock/theme names/duration options/buttons, and sticky recipient CTA (`Make one back for them →` → `TRILINGUAL_ROUTES.valentineLoveNotes[locale]`).
  - **Standing red lines preserved 100%:** `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, strict CSP, zero `adsbygoogle` or ad containers.
- `public/capsule/capsule-app.js` & `public/capsule/capsule-lib.js`:
  - Read `const locale = root.dataset.locale || 'en'` (also synced from API `capsule.locale`), pull all dynamic strings from `CAPSULE_RUNTIME_UI[locale]`.
  - Localize `formatDisplayDate(iso, locale)`, `formatCountdown(ms, locale)` (`1j 2h 3m` in FR, `1d 2h 3m` in EN/ES), `formatClock(ms, locale)`, `buildIcs(..., locale)`, `shareMessage(..., locale)`, `copyAllText(..., locale)`, `backupMailto(..., locale)`, `drawShareImage()` (9:16 PNG), and `buildPrintSheet()` (A4 keepsake PDF). Default `locale = 'en'` keeps all existing unit tests green.

---

## 6. First-Screen Plan & `scripts/check-fold.mjs` Extension

### 6.1 Scoping Guarantee
`src/styles/fold-hero.css` is ONLY imported by **9 pages**:
- 3 homepages: `/`, `/fr/`, `/es/` (wrapped in `<div class="fold-hero fold-hero--home">`)
- 6 countdown pages: `/christmas/`, `/valentines-day/`, `/fr/noel/`, `/es/navidad/`, `/fr/saint-valentin/`, `/es/dia-de-san-valentin/` (wrapped in `<div class="fold-hero">`)

Every selector stays scoped under `.fold-hero` or `.fold-hero--home`, guaranteeing the remaining **53 pages** are byte-identical (verified by `tests/fold-cta.test.ts`).

### 6.2 Homepage Dual-Tool Group (`/`, `/fr/`, `/es/`)
New component `src/components/HomeToolsCta.astro` placed directly after `<Countdown mode="next" locale={locale} />` (inside `.fold-hero.fold-hero--home`) and **before** `<p class="countdown-context-note">` (preserving all existing copy, word counts within `220–650`, and exact `<h2>` list in `seo-baseline.json` — zero `<h1..h6>` inside the CTA group):

| Locale | Tree Tool CTA (`href`) | Capsule Tool CTA (`href`) |
| --- | --- | --- |
| `en` (`/`) | `✨ Make a 2027 New Year Tree Card →` (`/christmas-tree/`) | `Create Love Notes Capsule →` (`/valentine-love-notes/`) |
| `fr` (`/fr/`) | `✨ Créer ma carte sapin du Nouvel An 2027 →` (`/fr/sapin-de-noel-texte/`) | `Créer une Capsule Saint-Valentin →` (`/fr/capsule-mots-doux-saint-valentin/`) |
| `es` (`/es/`) | `✨ Crear tarjeta árbol de Año Nuevo 2027 →` (`/es/arbol-de-navidad-texto/`) | `Crear Cápsula de Amor →` (`/es/capsula-mensajes-san-valentin/`) |

- **Desktop (`>= 768px`)**: `.fold-dual` uses `display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 0 0 1.1rem;`. Each card is a compact clickable `<a class="fold-dual-card" data-fold-cta-link>` (height ≤ 80 px, subtle evergreen/gold tint for Tree and rose tint for Capsule, concise 1-line subtitle + bold CTA label). Projected bottom: ~`640–660 px` (fits inside both `1440×900` AND `1366×768`).
- **Mobile (`< 768px`, `390×844`)**:
  - `.fold-hero--home` applies tighter mobile hero metrics so BOTH stacked pills clear mobile browser bottom toolbars (target `maxBottom ≤ 785 px`, leaving ≥ 59 px clearance inside `844 px`):
    - `h1`: `font-size: 1.42rem; line-height: 1.12; margin-block-end: 0.35rem;` (keeps FR/ES 3-line h1 to 2 lines!)
    - `.lead`: `font-size: 0.92rem; line-height: 1.36; margin-block-end: 0.3rem;`
    - `.countdown-card`: `margin-block: 0.35rem 0.6rem; padding: 0.72rem;`
    - `.countdown-tile`: `padding: 0.45rem 0.35rem;` + `.countdown-value`: `font-size: clamp(1.7rem, 5.5vw, 2.2rem);`
    - `.countdown-summary`: `margin-block-start: 0.45rem; font-size: 0.82rem;`
  - `.fold-dual` switches to `grid-template-columns: 1fr; gap: 8px;`: desktop sub-copy hides (`display: none`), leaving **two high-contrast single-line pill `<a>` buttons** (`min-height: 44px`, `line-height: 44px`, full width, `white-space: nowrap`, `font-size: clamp(0.84rem, 3.6vw, 0.96rem)`, evergreen-gold pill for Tree + rose pill for Capsule, decorative emoji `<span aria-hidden="true">🎄</span>` / `💌`).
  - Also update `.countdown-context-note` inside `.fold-hero--home` to `margin: 0.75rem 0 1.25rem;` (overrides global `-1rem` top margin so it never collides with `.fold-dual`).

### 6.3 Four FR/ES Countdown CTA Strips
Exact `.fold-hero` + `.fold-cta` pattern from `/christmas/` and `/valentines-day/` (zero `<h2>` tags, zero `COMMERCIAL_WORD_RE` words, placed between `<Countdown>` and first `<h2>`):

| Page | Target | Label | Desktop copy | Desktop button | Mobile single-line pill |
| --- | --- | --- | --- | --- | --- |
| `/fr/noel/` | `/fr/sapin-de-noel-texte/` | `SAPIN DE NOËL TEXTE` | `Transformez 9 courtes lignes en affiche de sapin lumineux à partager avec vos proches.` | `Créer mon sapin →` | `🎄 Transformez 9 lignes en sapin de Noël lumineux →` |
| `/es/navidad/` | `/es/arbol-de-navidad-texto/` | `ÁRBOL DE NAVIDAD DE TEXTO` | `Convierte 9 frases cortas en un póster navideño luminoso para compartir con los tuyos.` | `Crea tu árbol →` | `🎄 Convierte 9 frases en un árbol navideño luminoso →` |
| `/fr/saint-valentin/` | `/fr/capsule-mots-doux-saint-valentin/` | `CAPSULE DE MOTS DOUX` | `Transformez ce décompte en capsule de mots doux à ouvrir chaque jour — en ligne, sans impression.` | `Créer ma capsule →` | `💌 Créez une capsule de mots doux à ouvrir chaque jour →` |
| `/es/dia-de-san-valentin/` | `/es/capsula-mensajes-san-valentin/` | `CÁPSULA DE MENSAJES DE AMOR` | `Convierte esta cuenta regresiva en una cápsula diaria de mensajes de amor — online, sin imprimir.` | `Crear cápsula →` | `💌 Crea una cápsula diaria de mensajes de amor →` |

### 6.4 Extending `scripts/check-fold.mjs`
Expand `PAGES` from 2 → **9** entries:
- **3 homepages** (`/`, `/fr/`, `/es/`): `hrefs: [treeHref, capsuleHref]`, `dual: true`. At `1440×900`, `1366×768`, and `390×844`:
  - Assert both CTA links are visible (`visibleCtas === 2`, one per `href`).
  - Assert every CTA's `bottom <= window.innerHeight` (and on `390×844`, warn/assert `bottom <= 810` for mobile bottom-toolbar safety margin, hard fail if `> 844`).
  - Desktop: both cards share the same `top` (±2 px, side-by-side) and `cardHeight <= 84`.
  - Mobile (`390×844`): all 4 countdown tiles inside viewport, each pill `height >= 44`, single-line (no overflow or wrap).
- **6 countdown pages** (`/christmas/`, `/valentines-day/`, `/fr/noel/`, `/es/navidad/`, `/fr/saint-valentin/`, `/es/dia-de-san-valentin/`): existing single-CTA assertions at all 3 viewports.

---

## 7. Sitemap 62, Hreflang Matrix & Validator / Test Changes

### 7.1 Sitemap 62 & Complete Hreflang Matrix
Total sitemap URLs: **56 + 6 = 62** (zero `?tree=` parameter URLs, zero `/c/*` URLs).

**7 Trilingual Groups (`trilingualRoutes` in `src/data/routes.json` — each emits 4 `<link rel="alternate">` tags: `en`, `fr`, `es`, `x-default → en`, and shows header `EN | FR | ES` switcher):**

| Group Key | `en` (also `x-default`) | `fr` | `es` | Status |
| --- | --- | --- | --- | --- |
| `home` | `/` | `/fr/` | `/es/` | Existing |
| `valentines` | `/valentines-day/` | `/fr/saint-valentin/` | `/es/dia-de-san-valentin/` | Existing |
| `christmas` | `/christmas/` | `/fr/noel/` | `/es/navidad/` | Existing |
| `newYear` | `/new-years-day/` | `/fr/jour-de-lan/` | `/es/ano-nuevo/` | Existing |
| `christmasTree` | `/christmas-tree/` | `/fr/sapin-de-noel-texte/` | `/es/arbol-de-navidad-texto/` | **Promoted to trilingual (+2)** |
| `valentineLoveNotes` | `/valentine-love-notes/` | `/fr/capsule-mots-doux-saint-valentin/` | `/es/capsula-mensajes-san-valentin/` | **Promoted to trilingual (+2)** |
| `loveNotesLibrary` | `/14-days-of-love-notes/` | `/fr/14-jours-de-mots-doux/` | `/es/14-dias-de-mensajes-de-amor/` | **Promoted to trilingual (+2)** |

- **EN-only routes (`enOnlyRoutes`)**: 35 routes (`38 - 3` promoted) → emit self `en` + `x-default`, hide language switcher.
- **Single-locale routes (`singleLocaleRoutes`)**: 6 routes (FR/ES `holidays2027`, `ponts/puentes2027`, `privacy`) → emit single self `fr` or `es`, hide language switcher.
- **Count check**: `(7 × 3) + 35 + 6 = 21 + 35 + 6 = 62`.

### 7.2 Required Registry, Layout, Validator & Existing-Test Updates
1. `src/data/routes.json`: move `christmasTree`, `valentineLoveNotes`, `loveNotesLibrary` to `trilingualRoutes`; append the 6 new paths to `sitemapPaths` (total 62).
2. `src/lib/i18n.ts`: point `CHRISTMAS_TREE_ROUTE`, `VALENTINE_LOVE_NOTES_ROUTE`, `LOVE_NOTES_LIBRARY_ROUTE` to `routesConfig.trilingualRoutes.*.en`; export `isTrilingualRouteKey(group)`.
3. `src/layouts/BaseLayout.astro`: generalize `switchTargets` using `isTrilingualRouteKey(routeGroup)`; add the 6 new FR/ES links to the `Français & Español` footer column.
4. `src/data/sitemapLastmod.ts`: add `'2026-12-16'` entries for all 6 new paths and update modified routes.
5. `src/data/llmsDirectory.ts`: add 3 FR entries under `French pages (Français)` and 3 ES entries under `Spanish pages (Español)` (required by `tests/countdown.test.ts`).
6. `scripts/validate-site.mjs`:
   - Expand `CHRISTMAS_TREE_ROUTES` (3), `LOVE_NOTES_ROUTES` (3), `LOVE_NOTES_LIBRARY_ROUTES` (3); add all 6 capsule/library routes to `COMMERCIAL_EXEMPT_PAGES` and all 3 tree routes to `APP_PAGES`.
   - Extend section `3d` to verify all 3 library pages (hash links only, zero `?preset=`, 56 static notes in HTML, ≥ 1000 words) and all 3 creator pages (default 3 days, required UI IDs, ≥ 600 words).
   - Extend section `3e` to verify all 3 tree pages (localized required strings, ≥ 500 words, indexable, no `.innerHTML`/`fetch`/`localStorage` in `src/components/ChristmasTreePage.astro` and `src/lib/christmasTree/*`), plus tree CTA cards on `/christmas/`, `/fr/noel/`, `/es/navidad/`.
   - Reject `?` query params in `sitemap.xml` (in addition to `/c/`).
7. Existing tests to update:
   - `tests/countdown.test.ts`: `SITEMAP_PATHS` size `56 → 62`; add symmetric hreflang assertions for `christmasTree`, `valentineLoveNotes`, `loveNotesLibrary`.
   - `tests/seo-regression.test.ts`: sitemap count `56 → 62`; zero `?` or `/c/` in sitemap or `llms.txt`; verify all 55 baseline routes keep identical TDH + h2s.
   - `tests/fold-cta.test.ts`: expand to all 6 countdown pages + 3 homepages; allowlist those exact 9 routes for `.fold-hero` scoping.
   - `tests/christmas-tree.test.ts` & `tests/christmas-tree-page.test.ts`: update for `to`/`from`/`lang`, French elision, `countelle.com` watermark, `?tree=` + `#tree=` compatibility, and FR/ES pages.

---

## 8. Test Plan Mapped to Acceptance Criteria

| Acceptance Item (`trilingual-r1.md`) | Automated Tests & Verification Commands |
| --- | --- |
| **A1.** `npm run build` 0 errors; sitemap exactly 62 URLs (no params, no `/c/*`) | `npm run verify` (`astro check` + `astro build` + `vitest run` + `validate:site` + `validate:a11y`); `tests/seo-regression.test.ts` & `tests/countdown.test.ts` assert 62 unique URLs, zero `?`, zero `/c/*`, symmetric hreflang across all 7 trilingual groups, exact 1:1 `llms.txt` & `sitemapLastmod` parity, 55-route TDH+h2 zero regression. |
| **A2.** With `from="Alex"`, `to="Sarah"`: web preview, Canvas PNG, and `/api/og/christmas-tree` show centered `— From Alex —` / `— De la part d'Alex —` / `— De parte de Alex —` and `countelle.com` as a light bottom watermark | `tests/christmas-tree.test.ts`: unit tests for `formatDisplaySubtitle`, `formatSignature`, French elision matrix (`Alex`, `Élodie`, `Hélène`, `Hugo`, `Yves` vs `Marie`, `Lucas`, `Henri`, `Yann`), default wishes without `from`, `buildScene` geometry (`y=1358` signature, `y=1412` `countelle.com` low-contrast watermark), `renderSvgString` & `renderCanvas` recording assertions, and legacy `#tree=` v1 decoding.<br>`tests/christmas-tree-og.test.ts`: tests `buildOgSvg(state)` output for EN/FR/ES (`Alex`/`Sarah`), `GET /api/og/christmas-tree?tree=...` returning valid PNG (`\x89PNG` signature, 1200×630 IHDR dimensions, `X-Robots-Tag: noindex, nofollow`), fallback to static PNG on invalid/missing payload, and `functions/christmas-tree/index.ts` (+ FR/ES) rewriting `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag`, `og:image`, `twitter:image`, and `og:url` on `?tree=` while passing clean URLs through unchanged. |
| **A3.** No untranslated English UI on all 6 new FR/ES pages (nor on FR/ES `/c/*` capsules) | `tests/i18n-completeness.test.ts`: recursive dictionary key/length parity + `fr !== en` / `es !== en` check (with audited proper-noun allowlist) + built-HTML English-leak scan across all 6 new FR/ES pages + `FOURTEEN_DAY_WORDING_BY_LOCALE` check on 3/7-day presets.<br>`tests/capsule-api.test.ts`: `POST /api/capsules` stores validated `locale` (`'en'\|'fr'\|'es'`, rejects invalid with 400, defaults omitted to `'en'`), `GET /api/capsules/:slug` returns `locale`, `GET /c/:slug` & `/c/:slug/manage` render `<html lang="fr|es">` with localized shell copy, localized links, zero English UI leaks, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, zero ads. |
| **A4.** At `1440×900` and `390×844` (plus `1366×768`), on `/`, `/fr/`, `/es/` both tool buttons are fully above the fold (and FR/ES countdown CTAs too) | `npm run check:fold` (`scripts/check-fold.mjs`) in headless Chromium across all 9 pages × 3 viewports (`1440×900`, `1366×768`, `390×844`): asserts every visible CTA `bottom <= innerHeight`, 4 countdown tiles visible on mobile, mobile pills `>= 44px` tall and single-line (no clip/wrap), desktop cards `<= 84px` tall; plus `tests/fold-cta.test.ts` static HTML & `.fold-hero` scoping gate. |

---

## 9. Phase 2 Work Breakdown (Ordered Chunks for Claude)

Execute in order; run `npm run verify` after each chunk so regressions surface immediately.

1. **Chunk 1 — Route Taxonomy, Language Switcher & Footer Infrastructure**
   - Update `src/data/routes.json` (promote 3 groups to `trilingualRoutes`, add 6 paths → 62), `src/lib/i18n.ts`, `src/layouts/BaseLayout.astro` (generalize `switchTargets`, add 6 footer links), `src/data/sitemapLastmod.ts`, `src/data/llmsDirectory.ts`, `public/robots.txt` (`Allow: /api/og/`).
2. **Chunk 2 — Tree Model (`to`/`from`/`lang`), French Elision, Poster Layout & `?tree=` Codec**
   - Update `src/lib/christmasTree/model.ts`, `hash.ts`, `layout.ts`, `scene.ts`, `render.ts`; create `src/lib/christmasTree/presets.ts` (EN/FR/ES 5+Custom) and `src/lib/christmasTree/i18n.ts`.
   - Extract `src/components/ChristmasTreePage.astro` + `src/lib/christmasTree/client.ts`; wire `src/pages/christmas-tree/index.astro`, `src/pages/fr/sapin-de-noel-texte/index.astro`, `src/pages/es/arbol-de-navidad-texto/index.astro`.
   - Update `tests/christmas-tree.test.ts` & `tests/christmas-tree-page.test.ts`.
3. **Chunk 3 — Dynamic OG Endpoint (`/api/og/christmas-tree`) & `?tree=` Meta Middleware**
   - Install `@resvg/resvg-wasm` and commit subsetted Latin+Latin-Ext TTFs in `public/fonts/og/` (verify bundle size with `npx wrangler pages functions build`).
   - Implement `src/lib/christmasTree/ogScene.ts`, `functions/api/og/christmas-tree.ts`, `functions/_shared/treePageMeta.ts`, and the 3 route functions (`functions/christmas-tree/index.ts`, `functions/fr/sapin-de-noel-texte/index.ts`, `functions/es/arbol-de-navidad-texto/index.ts`).
   - Add `tests/christmas-tree-og.test.ts` (verifying PNG output, `— From Alex —` / `— De la part d'Alex —` / `— De parte de Alex —`, `countelle.com`, fallback, and `noindex, nofollow`).
4. **Chunk 4 — D1 Migration `0003_add_capsule_locale.sql`, API & Multilingual `/c/*`**
   - Create `migrations/0003_add_capsule_locale.sql`; update `src/lib/capsule/types.ts`, `functions/_shared/capsule.ts`, `functions/api/capsules/index.ts`, `functions/api/capsules/[slug].ts`.
   - Create `public/capsule/capsule-i18n.js`; localize `functions/_shared/capsulePage.ts`, `functions/c/[slug]/index.ts`, `functions/c/[slug]/manage.ts`, `public/capsule/capsule-app.js`, `public/capsule/capsule-lib.js`.
   - Expand `tests/capsule-api.test.ts` for `locale` storage/validation and FR/ES `/c/*` SSR + security headers.
5. **Chunk 5 — Parametrized Capsule Creator & 14-Day Library (EN/FR/ES)**
   - Expand `src/lib/capsule/presets.ts` with native FR & ES 14/7/3-day sets + `FOURTEEN_DAY_WORDING_BY_LOCALE`.
   - Create `src/lib/capsule/creatorI18n.ts`, `src/lib/capsule/libraryI18n.ts`, `src/lib/capsule/creatorClient.ts`, `src/components/CapsuleCreatorPage.astro`, `src/components/LoveNotesLibraryPage.astro`.
   - Wire EN + 4 new FR/ES pages (`/fr/capsule-mots-doux-saint-valentin/`, `/fr/14-jours-de-mots-doux/`, `/es/capsula-mensajes-san-valentin/`, `/es/14-dias-de-mensajes-de-amor/`).
6. **Chunk 6 — First-Screen Dual-Tool Homepages & 4 FR/ES Countdown CTA Strips**
   - Extend `src/styles/fold-hero.css` with `.fold-hero--home` and `.fold-dual` rules; create `src/components/HomeToolsCta.astro`, `src/lib/homeToolsI18n.ts`, `src/components/FoldCtaStrip.astro`, `src/lib/foldCtaI18n.ts`.
   - Wire `/`, `/fr/`, `/es/`, `/fr/noel/`, `/es/navidad/`, `/fr/saint-valentin/`, `/es/dia-de-san-valentin/` (zero TDH/h2 changes).
   - Extend `scripts/check-fold.mjs` to all 9 pages × 3 viewports and run `npm run build && npm run check:fold` to confirm 100% PASS.
7. **Chunk 7 — Validator, Completeness Gate & Full Verification**
   - Update `scripts/validate-site.mjs`, `tests/countdown.test.ts`, `tests/seo-regression.test.ts`, `tests/fold-cta.test.ts`.
   - Add `tests/i18n-completeness.test.ts`.
   - Run full gate: `npm run verify && npm run check:fold` (0 errors).

### Phase 4 Ops Reminder (Deploy Order)
1. Apply remote D1 migration FIRST: `CLOUDFLARE_ACCOUNT_ID=f3058e60c84ec0cbd9c7c8bf8965069a npx wrangler d1 migrations apply countelle-capsules --remote`.
2. Push / deploy Cloudflare Pages (`countelle`).
3. Prod smoke checks:
   - `sitemap.xml` has 62 `<loc>`, zero `?`, zero `/c/`.
   - All 6 new FR/ES pages return HTTP 200; header switcher maps accurately.
   - `curl -sI "https://countelle.com/christmas-tree/?tree=<valid>"` includes `X-Robots-Tag: noindex, nofollow`; HTML contains `<meta name="robots" content="noindex, nofollow">` and `/api/og/christmas-tree?tree=`.
   - `curl -sI "https://countelle.com/api/og/christmas-tree?tree=<valid>"` returns `200 image/png` (non-fallback, `X-Robots-Tag: noindex, nofollow`) for EN/FR/ES `from=Alex, to=Sarah`.
   - Create & verify a `locale: 'fr'` test capsule via prod API → `/c/<slug>` renders `<html lang="fr">` with `X-Robots-Tag` + `Referrer-Policy` + zero ads → delete test row from remote D1.
   - Run `FOLD_BASE_URL=https://countelle.com node scripts/check-fold.mjs` across all 9 pages × 3 viewports.
