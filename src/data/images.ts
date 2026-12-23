/**
 * Image Asset Registry — the single file to edit to change any image.
 *
 * HOW TO USE:
 *   1. Drop your image file in assets/images/ (any name, jpg or png)
 *   2. Find the entry for the thing you want to change below
 *   3. Update the path inside require('...') to point to your file
 *
 * Example — to use your own photo for the Coffee product:
 *   coffee: require('../../assets/images/coffee.jpg'),
 * becomes:
 *   coffee: require('../../assets/images/my_coffee_photo.jpg'),
 *
 * APP ICONS (icon, splash, android adaptive icons) are configured in app.json,
 * not here. Replace those files directly in assets/ keeping the same names.
 */

export const images = {
  // ─── Logo ──────────────────────────────────────────────────────────────────
  logo: require('../../assets/favicon.svg'),

  // ─── Screen backgrounds ─────────────────────────────────────────────────────
  loginBg:        require('../../assets/images/login_bg.jpg'),        // Login screen
  heroLanding:    require('../../assets/images/hero_landing.jpg'),     // Landing slideshow slide 1
  slide2:         require('../../assets/images/slide2.png'),           // Landing slideshow slide 2
  slide3:         require('../../assets/images/slide3.png'),           // Landing slideshow slide 3
  heroOnboarding: require('../../assets/images/hero_landing.jpg'),     // Onboarding hero background (same photo as landing)
  hills:          require('../../assets/images/hills.jpg'),             // Signup screen photo; default fallback

  // ─── Stories — one entry per story ──────────────────────────────────────────
  // Shown as the local fallback when the remote image (commonsImageCache.json)
  // is unavailable. Change the path to give a story its own dedicated photo.
  storyGihanga:      require('../../assets/images/Gihanga.png'),       // "Gihanga Ngomijana"
  storyNyirarucyaba: require('../../assets/images/nyira.png'),       // "Nyirarucyaba"
  storyRuganzu:      require('../../assets/images/Ru.png'),    // "King Ruganzu II Ndoli"
  storyKigeli:       require('../../assets/images/Ki.png'),   // "Kigeli IV Rwabugiri"
  storyRyangombe:    require('../../assets/images/Rya.png'),   // "Ryangombe"
  storyInanga:       require('../../assets/images/In.png'),    // "The Inanga and the Poet-King"

  // ─── Gallery — shared across story detail pages ────────────────────────────
  dance:     require('../../assets/images/dance.jpg'),
  imigongo:  require('../../assets/images/imigongo.jpg'),
  basket:    require('../../assets/images/basket.jpg'),
  lakeKivu:  require('../../assets/images/lake_kivu.jpg'),
  artisan:   require('../../assets/images/artisan.jpg'),
  volcanoes: require('../../assets/images/volcanoes.jpg'),
  kigali:    require('../../assets/images/kigali.jpg'),
  festival:  require('../../assets/images/festival.jpg'),

  // ─── Products (Shop) ───────────────────────────────────────────────────────
  tea:      require('../../assets/images/tea.jpg'),
  coffee:   require('../../assets/images/coffee.jpg'),
  honey:    require('../../assets/images/honey.jpg'),
  tshirt:   require('../../assets/images/t.png'),
  bracelet: require('../../assets/images/b.png'),
  pen:      require('../../assets/images/p.png'),

  // ─── Events ─────────────────────────────────────────────────────────────────
  coffeeHarvest: require('../../assets/images/coffee_harvest.jpg'),

  // ─── Explore / Destination cards — one entry per card ───────────────────────
  exploreRoyalCourt: require('../../assets/images/nya.png'),      // Royal court / Nyanza
  exploreBuhanga:    require('../../assets/images/bu.png'),       // Sacred forest
  exploreRuganzu:    require('../../assets/images/Ru.png'),   // Virunga volcanoes
  exploreLakeKivu:   require('../../assets/images/lake_kivu.jpg'),   // Lake Kivu
  exploreInanga:     require('../../assets/images/In.png'),    // Inanga instrument
  exploreNyanza:     require('../../assets/images/nya.png'),      // Nyanza / southern Rwanda
  exploreIntore:     require('../../assets/images/dance.jpg'),       // Intore warrior dance
  exploreArtifact:   require('../../assets/images/imigongo.jpg'),   // Traditional crafts
  exploreWeaving:    require('../../assets/images/basket.jpg'),      // Basket weaving
  exploreSafari:     require('../../assets/images/hills.jpg'),       // Akagera / wildlife
  exploreImigongo:   require('../../assets/images/imigongo.jpg'),   // Imigongo art
} as const;

export type ImageKey = keyof typeof images;
