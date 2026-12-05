// prisma/seed.js
// Seeds the database with the same content the mobile app uses locally.
// Run: node prisma/seed.js  (or: npm run seed)

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { readFileSync } from 'node:fs';
import { imageColumnsFrom } from '../src/utils/credits.js';
import { makeDateLabel, parseEventInput } from '../src/utils/eventDates.js';

const prisma = new PrismaClient();

// ─── Stories ──────────────────────────────────────────────────
const stories = [
  {
    id: 'gihanga-ngomijana',
    title: 'Gihanga Ngomijana',
    subtitle: 'Buhanga Sacred Forest',
    category: 'Founding History',
    explorerCategory: 'royal',
    location: 'Buhanga Sacred Forest',
    summary: 'In Rwandan oral tradition, Gihanga is remembered as a founding king who brought people together and is associated with important crafts, royal symbols, and the sacred fire.',
    contentSummary: 'Stories about Gihanga connect the beginnings of the kingdom with creativity, craftsmanship, cattle, royal traditions, and the enduring memory of a fire that symbolized continuity.',
    body: JSON.stringify(['In Rwandan oral tradition, Gihanga is remembered as a founding king who brought people together and is associated with important crafts, royal symbols, and the sacred fire.', 'Stories about Gihanga connect the beginnings of the kingdom with creativity, craftsmanship, cattle, royal traditions, and the enduring memory of a fire that symbolized continuity. Versions differ because the story has been passed down orally.']),
    tags: ['Founding History', 'royal', 'Buhanga Sacred Forest'],
    gallery: [],
    imageKey: 'royal-court',
    relatedStoryIds: [],
    xpReward: 60,
    isDemo: false,
  },
  {
    id: 'nyirarucyaba',
    title: 'Nyirarucyaba',
    subtitle: 'Mount Kabuye',
    category: 'Founding History',
    explorerCategory: 'folklore',
    location: 'Mount Kabuye',
    summary: "A traditional story about Gihanga's daughter, remembered for bringing cattle and milk to her father's court.",
    contentSummary: "According to the story, Nyirarucyaba left a family dispute and began a new life. When she encountered cattle and discovered milk, she shared it with Gihanga.",
    body: JSON.stringify(["A traditional story about Gihanga's daughter, remembered for bringing cattle and milk to her father's court.", "According to the story, Nyirarucyaba left a family dispute and began a new life. When she encountered cattle and discovered milk, she shared it with Gihanga. The tale connects her curiosity and generosity with the importance cattle later held in Rwandan culture."]),
    tags: ['Founding History', 'folklore', 'Mount Kabuye'],
    gallery: [],
    imageKey: 'buhanga',
    relatedStoryIds: [],
    xpReward: 45,
    isDemo: false,
  },
  {
    id: 'ruganzu-ii-ndoli',
    title: 'King Ruganzu II Ndoli',
    subtitle: 'Nyabarongo River',
    category: 'Royal History',
    explorerCategory: 'warrior',
    location: 'Nyabarongo River',
    summary: 'An oral tradition about an exiled prince who crossed the Nyabarongo and returned to reclaim his place in the kingdom.',
    contentSummary: "Ruganzu's story follows his exile, growth, and return across the Nyabarongo.",
    body: JSON.stringify(["An oral tradition about an exiled prince who crossed the Nyabarongo and returned to reclaim his place in the kingdom.", "Ruganzu's story follows his exile, growth, and return across the Nyabarongo. Remembered as a determined leader, he symbolizes perseverance, belonging, and the courage to return home."]),
    tags: ['Royal History', 'warrior', 'Nyabarongo River'],
    gallery: [],
    imageKey: 'ruganzu',
    relatedStoryIds: [],
    xpReward: 50,
    isDemo: false,
  },
  {
    id: 'kigeli-iv-rwabugiri',
    title: 'Kigeli IV Rwabugiri',
    subtitle: 'Lake Kivu',
    category: 'Royal History',
    explorerCategory: 'warrior',
    location: 'Lake Kivu',
    summary: "A powerful nineteenth-century king remembered for expanding Rwanda's territory.",
    contentSummary: 'Rwabugiri ruled from 1853 to 1895. His reign brought territorial expansion and centralizing reforms.',
    body: JSON.stringify(["A powerful nineteenth-century king remembered for expanding Rwanda's territory and reorganizing its military and administration.", 'Rwabugiri ruled from 1853 to 1895. His reign brought territorial expansion and centralizing reforms, while also reshaping social and political relationships.']),
    tags: ['Royal History', 'warrior', 'Lake Kivu'],
    gallery: [],
    imageKey: 'lake-kivu',
    relatedStoryIds: [],
    xpReward: 55,
    isDemo: false,
  },
  {
    id: 'ryangombe',
    title: 'Ryangombe',
    subtitle: 'Virunga Volcanoes',
    category: 'Nature & Legend',
    explorerCategory: 'nature',
    location: 'Virunga Volcanoes',
    summary: "A legendary hunter in Rwandan oral tradition whose story connects courage, community, forests, and the Virunga mountains.",
    contentSummary: 'Ryangombe is remembered in stories as a skilled hunter who became associated with the spirit world and the wild landscape.',
    body: JSON.stringify(["A legendary hunter in Rwandan oral tradition whose story connects courage, community, forests, and the Virunga mountains.", "Ryangombe is remembered in stories as a skilled hunter who became associated with the spirit world and the wild landscape. His legend connects music, gathering, and community memory with Rwanda's forests and volcanoes."]),
    tags: ['Nature & Legend', 'nature', 'Virunga Volcanoes'],
    gallery: [],
    imageKey: 'buhanga',
    relatedStoryIds: [],
    xpReward: 50,
    isDemo: false,
  },
  {
    id: 'inanga-mazimpaka',
    title: 'The Inanga and the Poet-King',
    subtitle: 'Nyanza Royal Court',
    category: 'Traditional Music',
    explorerCategory: 'music',
    location: 'Nyanza Royal Court',
    summary: 'Discover the inanga, a traditional string instrument associated with storytelling, poetry, and Rwanda\'s royal court.',
    contentSummary: 'The inanga is a wooden trough zither whose music has carried poetry, memory, and cultural knowledge.',
    body: JSON.stringify(["Discover the inanga, a traditional string instrument associated with storytelling, poetry, and Rwanda's royal court.", "The inanga is a wooden trough zither whose music has carried poetry, memory, and cultural knowledge. Oral and court-poetry traditions remember kings such as Yuhi III Mazimpaka for their association with poetry and the instrument."]),
    tags: ['Traditional Music', 'music', 'Nyanza Royal Court'],
    gallery: [],
    imageKey: 'inanga',
    relatedStoryIds: [],
    xpReward: 45,
    isDemo: false,
  },
  // Explore stories (also used as destinations)
  {
    id: 'card-1',
    title: 'The Royal Palace of Nyanza',
    subtitle: 'Nyanza',
    category: 'Ubwami',
    explorerCategory: 'pre-colonial',
    era: 'pre-colonial',
    location: 'Nyanza',
    latitude: -2.358,
    longitude: 29.546,
    summary: "Explore Rwanda's royal heritage through the palace, traditional architecture, ceremonies, and court life.",
    body: JSON.stringify(["Explore Rwanda's royal heritage through the palace, traditional architecture, ceremonies, and court life."]),
    tags: ['Ubwami', 'pre-colonial', 'Nyanza'],
    gallery: [],
    imageKey: 'nyanza',
    relatedStoryIds: [],
    xpReward: 0,
    isDemo: false,
  },
  {
    id: 'card-2',
    title: 'Intore – The Dance of Warriors',
    subtitle: 'Nyanza',
    category: 'Ubutwari',
    explorerCategory: 'pre-colonial',
    era: 'pre-colonial',
    location: 'Nyanza',
    latitude: -1.97,
    longitude: 30.104,
    summary: 'Discover Intore, the energetic warrior dance passed down through generations.',
    body: JSON.stringify(['Discover Intore, the energetic warrior dance passed down through generations.']),
    tags: ['Ubutwari', 'pre-colonial', 'Nyanza'],
    gallery: [],
    imageKey: 'intore',
    relatedStoryIds: [],
    xpReward: 0,
    isDemo: false,
  },
  {
    id: 'card-3',
    title: 'Inanga – The Heart of Rwandan Music',
    subtitle: 'Nationwide',
    category: 'Umuziki',
    explorerCategory: 'pre-colonial',
    era: 'pre-colonial',
    location: 'Nationwide',
    latitude: -1.95,
    longitude: 29.9,
    summary: 'The inanga is a trough zither central to Rwandan musical tradition.',
    body: JSON.stringify(['The inanga is a trough zither central to Rwandan musical tradition.']),
    tags: ['Umuziki', 'pre-colonial', 'Nationwide'],
    gallery: [],
    imageKey: 'artifact',
    relatedStoryIds: [],
    xpReward: 0,
    isDemo: false,
  },
];

// ─── Researched stories (see prisma/data/stories.json) ───
// Real people and places, each with its sources and a CC-licensed photo.
const researchedStories = JSON.parse(readFileSync(new URL('./data/stories.json', import.meta.url), 'utf8')).map((s) => ({
  id: s.id,
  title: s.title,
  subtitle: s.subtitle,
  category: s.category,
  location: s.location,
  summary: s.summary,
  body: s.body,
  tags: s.tags,
  gallery: [],
  imageKey: null,
  ...imageColumnsFrom(s.image),
  relatedStoryIds: [],
  sourceNote: s.sourceNote,
  sources: s.sources,
  isDemo: false,
  isPublished: true,
}));

// ─── Destinations (researched places, see prisma/data/places.json) ───
// Same file as the app's src/data/content/places.json. Coordinates come from
// Wikipedia / Wikidata / OpenStreetMap; photos from Wikimedia Commons.
const places = JSON.parse(readFileSync(new URL('./data/places.json', import.meta.url), 'utf8'));
const destinations = places.map((p) => ({
  id: p.id,
  name: p.name,
  nameRw: p.nameRw,
  category: p.category,
  summary: p.summary,
  description: p.description,
  latitude: p.latitude,
  longitude: p.longitude,
  district: p.district,
  province: p.province,
  howToGetThere: p.howToGetThere,
  bestTime: p.bestTime,
  officialUrl: p.officialUrl,
  sources: p.factSources,
  imageKey: null,
  ...imageColumnsFrom(p.image),
  isDemo: false,
  isPublished: true,
}));

// ─── Events (researched, Dec 2026 – Dec 2027, see prisma/data/events.json) ───
// Same file as the app's src/data/content/events.json. Every event lists its
// sources; dates are marked confirmed, recurring (public holidays) or tba.
const researchedEvents = JSON.parse(readFileSync(new URL('./data/events.json', import.meta.url), 'utf8'));
const events = researchedEvents.map((e) => {
  const start = parseEventInput(e.startDate);
  const end = parseEventInput(e.endDate);
  const row = {
    id: e.id,
    title: e.title,
    category: e.category,
    location: e.venue || 'To be announced',
    startsAt: start.date,
    endsAt: end.date,
    allDay: start.date ? start.dateOnly : true,
    dateStatus: e.dateStatus,
    typicalMonth: e.typicalMonth,
    recurrence: e.recurrence,
    district: e.district,
    latitude: e.latitude,
    longitude: e.longitude,
    organizer: e.organizer,
    officialUrl: e.officialUrl,
    ticketUrl: e.ticketUrl,
    isFree: e.isFree,
    opportunities: e.opportunities,
    sources: e.sources,
    summary: e.summary,
    description: e.description,
    imageKey: null,
    ...imageColumnsFrom(e.image),
    isDemo: false,
    isPublished: true,
  };
  return { ...row, dateLabel: makeDateLabel(row) };
});
const SAMPLE_EVENT_IDS = ['e-festival', 'e-coffee', 'e-crafts'];

// ─── Artisans ─────────────────────────────────────────────────
const artisans = [
  { id: 'artisan-1', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-2', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-3', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-4', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-5', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-6', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-7', name: 'CodeHills', location: 'Rwanda' },
  { id: 'artisan-8', name: 'CodeHills', location: 'Rwanda' },
];

// ─── Products ─────────────────────────────────────────────────
const products = [
  { id: 'p-imigongo', name: 'Imigongo Art', slug: 'imigongo-art', shortDescription: 'A hand-made geometric wall piece in the Imigongo style.', description: 'A hand-made geometric wall piece in the Imigongo style.', category: 'Art', categoryId: 'art', priceRwf: 15000, craftsmanship: 'Each piece is shaped and painted by hand.', tags: ['Handmade', 'Local'], imageKey: 'imigongo', gallery: [], artisanId: 'artisan-1', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-1', isDemo: false },
  { id: 'p-coffee', name: 'Rwandan Coffee', slug: 'rwandan-coffee', shortDescription: 'Whole-bean coffee from Rwandan hills, roasted in small batches.', description: 'Whole-bean coffee from Rwandan hills, roasted in small batches.', category: 'FoodAndDrinks', categoryId: 'food-drinks', priceRwf: 8000, craftsmanship: 'Grown, washed and dried by local producers.', tags: ['Local', 'Small batch'], imageKey: 'coffee', gallery: [], artisanId: 'artisan-2', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-2', isDemo: false },
  { id: 'p-basket', name: 'Traditional Basket', slug: 'traditional-basket', shortDescription: 'Handwoven by local artisans.', description: 'Handwoven by local artisans, this basket represents our heritage and craftsmanship.', category: 'Handicrafts', categoryId: 'handicrafts', priceRwf: 12000, craftsmanship: 'Coiled and woven by hand over several days.', tags: ['Handmade', 'Local', 'Woven'], imageKey: 'basket', gallery: [], artisanId: 'artisan-3', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-3', isDemo: false },
  { id: 'p-honey', name: 'Tea Hills Honey', slug: 'tea-hills-honey', shortDescription: 'Natural honey from a small local producer.', description: 'Natural honey from a small local producer.', category: 'FoodAndDrinks', categoryId: 'food-drinks', priceRwf: 10000, craftsmanship: 'Collected in small quantities by local beekeepers.', tags: ['Local', 'Natural'], imageKey: 'honey', gallery: [], artisanId: 'artisan-4', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-1', isDemo: false },
  { id: 'p-tea', name: 'Highland Tea', slug: 'highland-tea', shortDescription: 'Loose-leaf tea from the hills.', description: 'Loose-leaf tea from the hills.', category: 'FoodAndDrinks', categoryId: 'food-drinks', priceRwf: 6000, craftsmanship: 'Leaves are picked by hand and dried locally.', tags: ['Local', 'Loose leaf'], imageKey: 'tea', gallery: [], artisanId: 'artisan-5', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-2', isDemo: false },
  { id: 'shop-tshirt', name: 'Traditional T-Shirt', slug: 'traditional-tshirt', shortDescription: 'Printed with patterns inspired by Rwandan heritage.', description: 'Comfort · Culture · Style. Printed with patterns inspired by Rwandan heritage.', category: 'Handicrafts', categoryId: 'handicrafts', priceRwf: 25000, craftsmanship: 'Cut and printed in small runs.', tags: ['Comfort', 'Culture', 'Style'], imageKey: 'tshirt', gallery: [], artisanId: 'artisan-6', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-3', isDemo: false },
  { id: 'shop-bracelet', name: 'Handcrafted Bracelet', slug: 'handcrafted-bracelet', shortDescription: 'A one-off piece made by hand.', description: 'Natural materials · Unique Design. A one-off piece made by hand.', category: 'Handicrafts', categoryId: 'handicrafts', priceRwf: 12000, craftsmanship: 'Beads and fibres are strung by hand.', tags: ['Natural materials', 'Unique design'], imageKey: 'bracelet', gallery: [], artisanId: 'artisan-7', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-1', isDemo: false },
  { id: 'shop-pen', name: 'Cultural Pen', slug: 'cultural-pen', shortDescription: 'A carved pen decorated with traditional motifs.', description: 'Elegant · Durable · Inspired. A carved pen decorated with traditional motifs.', category: 'Handicrafts', categoryId: 'handicrafts', priceRwf: 8000, craftsmanship: 'Carved and finished by hand from local wood.', tags: ['Elegant', 'Durable', 'Inspired'], imageKey: 'pen', gallery: [], artisanId: 'artisan-8', sellerName: 'CodeHills', isActive: true, rewardStoryId: 'card-2', isDemo: false },
];

// ─── Learning resources ───────────────────────────────────────
const learningResources = [
  { id: 'l-start', title: 'Getting started', summary: 'First steps for a small craft or food business.', body: JSON.stringify(['Sample lesson text. The real business-learning material will be provided by the CodeHills team.', 'Topics planned for this section could include naming your business, choosing products and setting a fair price.']), sortOrder: 1, isDemo: true },
  { id: 'l-photos', title: 'Showing your products', summary: 'Simple ideas for presenting products well.', body: JSON.stringify(['Sample lesson text. Real guidance on product photography and descriptions will be added later.']), sortOrder: 2, isDemo: true },
  { id: 'l-stories', title: 'Telling your story', summary: 'Why the story behind a product matters.', body: JSON.stringify(['Sample lesson text. This section will explain how product stories can be linked to cultural stories in the app.']), sortOrder: 3, isDemo: true },
];

// ─── Admin dashboard account ───────────────────────────────────
// Override with ADMIN_EMAIL / ADMIN_PASSWORD before running the seed.
// Without both variables no admin is created: never fall back to a default password.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

async function seedAdmin() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    console.log('  - admin account skipped (set ADMIN_EMAIL and ADMIN_PASSWORD, 12+ characters)');
    return;
  }
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await prisma.user.upsert({
    where: { contact: ADMIN_EMAIL },
    update: { role: 'admin', isActive: true, passwordHash },
    create: {
      fullName: 'CodeHills Admin',
      contact: ADMIN_EMAIL,
      contactType: 'email',
      passwordHash,
      authProvider: 'password',
      role: 'admin',
      language: 'en',
      rememberMe: true,
      isActive: true,
    },
  });
}

async function main() {
  console.log('Seeding database…');

  // Stories: heritage stories above + researched, sourced stories
  for (const s of [...stories, ...researchedStories]) {
    await prisma.story.upsert({ where: { id: s.id }, update: s, create: s });
  }
  console.log(`  ✓ ${stories.length + researchedStories.length} stories`);

  // Destinations
  for (const d of destinations) {
    await prisma.destination.upsert({ where: { id: d.id }, update: d, create: d });
  }
  // Hide the old placeholder destinations (card-1 … card-6) that the researched list replaces.
  const hidden = await prisma.destination.updateMany({
    where: { id: { startsWith: 'card-' } },
    data: { isPublished: false },
  });
  console.log(`  ✓ ${destinations.length} destinations (${hidden.count} old placeholders unpublished)`);

  // Events
  for (const e of events) {
    await prisma.event.upsert({ where: { id: e.id }, update: e, create: e });
  }
  const hiddenEvents = await prisma.event.updateMany({ where: { id: { in: SAMPLE_EVENT_IDS } }, data: { isPublished: false } });
  console.log(`  ✓ ${events.length} events (${hiddenEvents.count} sample events unpublished)`);

  // Artisans
  for (const a of artisans) {
    await prisma.artisan.upsert({ where: { id: a.id }, update: a, create: a });
  }
  console.log(`  ✓ ${artisans.length} artisans`);

  // Products (stories must exist first for the FK)
  for (const p of products) {
    await prisma.product.upsert({ where: { id: p.id }, update: p, create: p });
  }
  console.log(`  ✓ ${products.length} products`);

  // Learning resources
  for (const l of learningResources) {
    await prisma.learningResource.upsert({ where: { id: l.id }, update: l, create: l });
  }
  console.log(`  ✓ ${learningResources.length} learning resources`);

  // Admin account for the web dashboard
  await seedAdmin();

  console.log('Seed complete.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
