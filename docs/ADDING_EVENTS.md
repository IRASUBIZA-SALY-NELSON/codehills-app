# Adding or updating events

Events live in one JSON file, kept in three identical copies:

| File | Used by |
|---|---|
| `docs/content-sources/events.json` | The research record (keep it in sync) |
| `src/data/content/events.json` | The app when no API is configured (development) |
| `umucocore-backend/backend/prisma/data/events.json` | The backend seed (`npm run seed`) |

A backend test (`tests/content-data.test.js`) fails if the app and backend copies differ, if a district is not one of Rwanda's 30, or if a source or photo licence is missing.

For a one-off change in production you can also use the admin dashboard (Events page). Seeding again later overwrites events that have the same `id`.

## Fields

```jsonc
{
  "id": "example-festival-2027",        // lowercase-with-dashes, unique, include the year
  "title": "Example Festival",
  "category": "Festival",                     // Festival | Coffee | Culture | Holiday | Business | Sport | Commemoration
  "startDate": "2027-07-12",                  // "YYYY-MM-DD" (all-day, Kigali) or "2027-07-12T18:00:00+02:00"; null if not announced
  "endDate": "2027-07-18",                    // same format, or null
  "dateStatus": "confirmed",                  // confirmed | recurring | tba
  "typicalMonth": null,                       // tba only: e.g. "September"
  "recurrence": null,                         // recurring only: e.g. "Every 1 July"
  "venue": "Venue name as the organiser gives it",
  "district": "Gasabo",                       // one of the 30 districts, or null (city-wide / nationwide)
  "latitude": null, "longitude": null,        // only from a published source (Wikipedia, OSM, the organiser)
  "summary": "One sentence for the list.",
  "description": "A short paragraph. Say when something is unconfirmed.",
  "organizer": "Organiser name",
  "officialUrl": "https://…",                 // the organiser's own page if there is one
  "ticketUrl": null,
  "isFree": true,                             // null if unknown
  "opportunities": "How local businesses could take part.",  // null for commemorations
  "sources": ["https://…"],                   // at least one; every date and venue must be checkable here
  "image": {                                  // or null; open licences only (CC0, CC BY, CC BY-SA, public domain)
    "commonsPage": "https://commons.wikimedia.org/wiki/File:…",
    "imageUrl": "https://upload.wikimedia.org/…/1280px-….jpg",
    "author": "…", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0"
  }
}
```

## Rules

- **Never guess a date, venue or coordinate.** If the organiser has not announced the date, use `"dateStatus": "tba"` with `typicalMonth`.
- **Past events drop off by themselves.** The app hides an event once its end date (or its start day) is over, so there is no need to delete them straight away.
- **Commemorations (Kwibuka):** use the `Commemoration` category, a respectful tone, and `"opportunities": null`. The app shows them without prices or business suggestions.
- **Photos:** use images from Wikimedia Commons (or the organiser's own, with written permission) and record the author and licence. The app shows the credit under the photo.

## After editing

```bash
cd umucocore-backend/backend
npm test            # checks the content files
npm run seed        # writes them to the database (needs DATABASE_URL)
```
