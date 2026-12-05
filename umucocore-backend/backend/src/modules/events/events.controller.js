import { prisma } from '../../config/database.js';
import { asyncHandler, ok } from '../../utils/http.js';
import { notFound } from '../../utils/errors.js';
import { imageCreditOf } from '../../utils/credits.js';
import { eventDateOut } from '../../utils/eventDates.js';

function format(e) {
  return {
    id: e.id,
    title: e.title,
    category: e.category,
    location: e.location,
    dateLabel: e.dateLabel,
    startsAt: eventDateOut(e.startsAt, e.allDay),
    endsAt: eventDateOut(e.endsAt, e.allDay),
    allDay: e.allDay ?? false,
    dateStatus: e.dateStatus ?? 'confirmed',
    typicalMonth: e.typicalMonth ?? null,
    recurrence: e.recurrence ?? null,
    district: e.district ?? null,
    latitude: e.latitude ?? null,
    longitude: e.longitude ?? null,
    organizer: e.organizer ?? null,
    officialUrl: e.officialUrl ?? null,
    ticketUrl: e.ticketUrl ?? null,
    isFree: e.isFree ?? null,
    opportunities: e.opportunities ?? null,
    sources: e.sources ?? [],
    summary: e.summary,
    description: e.description,
    imageKey: e.imageKey ?? null,
    imageUrl: e.imageUrl ?? null,
    imageCredit: imageCreditOf(e),
    isDemo: e.isDemo,
  };
}

export const listEvents = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const where = {
    isPublished: true,
    ...(category && category !== 'All' && { category }),
  };
  // Soonest first; undated (TBA) events last. The app hides past events.
  const items = await prisma.event.findMany({ where, orderBy: [{ startsAt: { sort: 'asc', nulls: 'last' } }, { title: 'asc' }] });
  ok(res, { items: items.map(format), total: items.length });
});

export const getEvent = asyncHandler(async (req, res) => {
  const event = await prisma.event.findFirst({ where: { id: req.params.id, isPublished: true } });
  if (!event) throw notFound('Event not found');
  ok(res, format(event));
});
