/**
 * Rwandan culture videos. Each is a public YouTube video whose owner allows
 * embedding (checked through YouTube oEmbed). The app never copies or
 * re-hosts them: it shows YouTube's thumbnail and opens the video on YouTube
 * in an in-app browser, credited to its channel. Nothing autoplays.
 */
import raw from './content/videos.json';

export interface CultureVideo {
  id: string;
  youtubeId: string;
  title: string;
  channel: string;
  channelUrl: string;
  url: string;
  durationLabel: string;
  topic: string;
  description: string;
  /** Event id prefixes this video relates to, e.g. "umuganura" matches "umuganura-2027". */
  relatedEventIds: string[];
}

export const cultureVideos: CultureVideo[] = (raw as (CultureVideo & { verifiedEmbeddable?: boolean })[])
  .filter((v) => v.verifiedEmbeddable !== false)
  .map(({ verifiedEmbeddable: _ignored, ...v }) => v);

/** YouTube's own thumbnail for a video. */
export const videoThumbnail = (v: CultureVideo) => `https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`;

/** Videos linked to an event, e.g. Umuganura highlights on the Umuganura 2027 page. */
export const videosForEvent = (eventId: string) =>
  cultureVideos.filter((v) => v.relatedEventIds.some((prefix) => eventId === prefix || eventId.startsWith(`${prefix}-`)));
