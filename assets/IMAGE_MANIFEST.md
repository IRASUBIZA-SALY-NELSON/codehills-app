# CodeHills Image Manifest

Every image the app needs is listed below. Replace the placeholder files with
real, licensed images **using the exact same file name**. No code changes are
needed — the app references these files by name.

## 1. App-level icons (in `assets/`, not `assets/images/`)

| File | Used for | Suggested content |
|------|----------|-------------------|
| `assets/icon.png` | App icon (iOS + Android standard) | CodeHills logo, 1024×1024 px |
| `assets/splash-icon.png` | Splash screen image (shown on launch) | Logo on transparent or dark background, ~200px wide |
| `assets/android-icon-foreground.png` | Android adaptive icon foreground | Logo silhouette on transparent, 432×432 px |
| `assets/android-icon-background.png` | Android adaptive icon background | Solid color or texture, 432×432 px (current bg: #4A2E1C) |
| `assets/android-icon-monochrome.png` | Android adaptive icon monochrome (themed) | White silhouette on transparent, 432×432 px |
| `assets/favicon.png` | Web favicon (referenced in app.json, **MISSING** — only favicon.svg exists) | 48×48 or 192×192 px logo |

## 2. Screen backgrounds (in `assets/images/`)

| File | ImageKey | Used for | Suggested content |
|------|----------|----------|-------------------|
| `assets/images/login_bg.jpg` | `loginBg` | LoginScreen full-bleed background | Rwandan landscape, dark/moody for text overlay |
| `assets/images/hero_landing.jpg` | `heroLanding` | LandingScreen slideshow slide 1 | Wide landscape photo of Rwanda |
| `assets/images/slide2.png` | `slide2` | LandingScreen slideshow slide 2 | Wide photo (heritage/culture theme) |
| `assets/images/slide3.png` | `slide3` | LandingScreen slideshow slide 3 | Wide photo (nature/community theme) |
| `assets/images/hero_onboarding.jpg` | `heroOnboarding` | OnboardingScreen hero background | Welcoming photo, works with dark gradient |
| `assets/images/hills.jpg` | `hills` | SignupScreen top photo; **default fallback** for unknown image keys; story galleries | Rolling hills / countryside landscape |

## 3. Stories

Each story has a **remote image** (fetched at runtime from Wikimedia/Google,
keyed in `commonsImageCache.json`) and a **bundled fallback** (local file used
when the remote URL fails). Replace the fallback files below with real images.

| Story ID | Title | Remote cache key (commonsImageCache.json) | Bundled fallback file | ImageKey |
|----------|-------|------------------------------------------|----------------------|----------|
| `gihanga-ngomijana` | Gihanga Ngomijana | `The Sacred Forests of Rwanda` | `assets/images/hills.jpg` | `hills` |
| `nyirarucyaba` | Nyirarucyaba | `Ubudehe – Community Self-Help` | `assets/images/hills.jpg` | `hills` |
| `ruganzu-ii-ndoli` | King Ruganzu II Ndoli | `Ingabo – The Royal Guard` | `assets/images/volcanoes.jpg` | `volcanoes` |
| `kigeli-iv-rwabugiri` | Kigeli IV Rwabugiri | `Kigeli IV Rwabugiri – The Warrior King` | `assets/images/lake_kivu.jpg` | `lakeKivu` |
| `ryangombe` | Ryangombe | `Mount Karisimbi` | `assets/images/volcanoes.jpg` | `volcanoes` |
| `inanga-mazimpaka` | The Inanga and the Poet-King | `Inanga – The Soul of Rwandan Music` | `assets/images/festival.jpg` | `festival` |

### Story gallery images (shared across all stories)

The app auto-generates a 3-image gallery for each story detail page by picking
from this shared pool (excluding the story's own fallback). Replace these with
real photos:

| File | ImageKey | Suggested content |
|------|----------|-------------------|
| `assets/images/hills.jpg` | `hills` | Countryside / terraced hills |
| `assets/images/dance.jpg` | `dance` | Traditional Intore dance performance |
| `assets/images/imigongo.jpg` | `imigongo` | Imigongo geometric art piece |
| `assets/images/basket.jpg` | `basket` | Handwoven Agaseke basket |
| `assets/images/lake_kivu.jpg` | `lakeKivu` | Lake Kivu shoreline / boats |
| `assets/images/artisan.jpg` | `artisan` | Artisan at work (crafting) |

## 4. Products (Shop)

| Product ID | Product name | Image file | ImageKey |
|------------|-------------|-----------|----------|
| `p-imigongo` | Imigongo Art | `assets/images/imigongo.jpg` | `imigongo` |
| `p-coffee` | Rwandan Coffee | `assets/images/coffee.jpg` | `coffee` |
| `p-basket` | Traditional Basket | `assets/images/basket.jpg` | `basket` |
| `p-honey` | Tea Hills Honey | `assets/images/honey.jpg` | `honey` |
| `p-tea` | Highland Tea | `assets/images/tea.jpg` | `tea` |
| `shop-tshirt` | Traditional T-Shirt | `assets/images/t.png` | `tshirt` |
| `shop-bracelet` | Handcrafted Bracelet | `assets/images/b.png` | `bracelet` |
| `shop-pen` | Cultural Pen | `assets/images/p.png` | `pen` |

All product `gallery` arrays are currently empty — if you add gallery images
per product, you'll need to add new image keys in `src/data/images.ts`.

## 5. Events

| Event ID | Event name | Image file | ImageKey |
|----------|-----------|-----------|----------|
| `e-festival` | Cultural Festival | `assets/images/festival.jpg` | `festival` |
| `e-coffee` | Coffee Harvest Experience | `assets/images/coffee_harvest.jpg` | `coffeeHarvest` |
| `e-crafts` | Craft Workshop | `assets/images/artisan.jpg` | `artisan` |

## 6. Explore / Destination cards

These cards use **logical image keys** that alias to bundled images via
`src/data/imageAliases.ts`. The alias mapping:

| Logical key | Aliases to (ImageKey) | Image file | Theme |
|-------------|----------------------|-----------|-------|
| `royal-court` | `kigali` | `assets/images/kigali.jpg` | Royal court / Nyanza palace |
| `buhanga` | `hills` | `assets/images/hills.jpg` | Sacred forest / nature |
| `ruganzu` | `volcanoes` | `assets/images/volcanoes.jpg` | Virunga volcanoes |
| `lake-kivu` | `lakeKivu` | `assets/images/lake_kivu.jpg` | Lake Kivu |
| `inanga` | `festival` | `assets/images/festival.jpg` | Inanga instrument / music |
| `nyanza` | `kigali` | `assets/images/kigali.jpg` | Nyanza / southern Rwanda |
| `intore` | `dance` | `assets/images/dance.jpg` | Intore warrior dance |
| `artifact` | `imigongo` | `assets/images/imigongo.jpg` | Traditional crafts |
| `weaving` | `basket` | `assets/images/basket.jpg` | Basket weaving |
| `safari` | `hills` | `assets/images/hills.jpg` | Akagera / wildlife |
| `imigongo` | `imigongo` | `assets/images/imigongo.jpg` | Imigongo art |

If you want **dedicated images** for the logical keys that currently share an
alias (e.g. a separate photo for `royal-court` vs `nyanza`, both of which use
`kigali.jpg` today), add the new file to `assets/images/`, register it in
`src/data/images.ts`, and update the alias in `src/data/imageAliases.ts`.

## 7. Logo

| File | Used for | Suggested content |
|------|----------|-------------------|
| `assets/favicon.svg` | App logo (used in `images.logo`, HomeScreen header, Logo component) | CodeHills official logo, SVG format |
| `assets/images/logo.png` | Currently **unused** (orphan file — logo uses favicon.svg) | Can be deleted, or repurpose by adding a new ImageKey in `src/data/images.ts` |

## Remote images (commonsImageCache.json)

`assets/images/commonsImageCache.json` contains ~60+ URLs (Google/Wikimedia)
keyed by story and destination titles. These are fetched at runtime, not
bundled. Two entries are base64 data-URIs and are deliberately skipped (too
heavy for story cards). To update or add remote images, edit that JSON file.

---

## Quick checklist — files to replace

### In `assets/`
- [ ] `icon.png`
- [ ] `splash-icon.png`
- [ ] `android-icon-foreground.png`
- [ ] `android-icon-background.png`
- [ ] `android-icon-monochrome.png`
- [ ] `favicon.png` (create this — only `.svg` exists)
- [ ] `favicon.svg` (logo)

### In `assets/images/`
- [ ] `login_bg.jpg`
- [ ] `hero_landing.jpg`
- [ ] `slide2.png`
- [ ] `slide3.png`
- [ ] `hero_onboarding.jpg`
- [ ] `hills.jpg`
- [ ] `lake_kivu.jpg`
- [ ] `volcanoes.jpg`
- [ ] `tea.jpg`
- [ ] `kigali.jpg`
- [ ] `imigongo.jpg`
- [ ] `basket.jpg`
- [ ] `coffee.jpg`
- [ ] `honey.jpg`
- [ ] `dance.jpg`
- [ ] `festival.jpg`
- [ ] `coffee_harvest.jpg`
- [ ] `artisan.jpg`
- [ ] `t.png` (t-shirt product)
- [ ] `b.png` (bracelet product)
- [ ] `p.png` (pen product)
