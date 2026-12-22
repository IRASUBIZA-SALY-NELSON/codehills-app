import type { FieldDef } from './CollectionPage';

/** Picture and credit fields shared by every collection that shows a photo. */
export const IMAGE_FIELDS: FieldDef[] = [
  {
    key: 'imageKey',
    label: 'Built-in image',
    type: 'text',
    nullable: true,
    half: true,
    section: 'Picture',
    hint: 'Name of an image bundled in the app. Leave empty to use the link.',
  },
  { key: 'imageUrl', label: 'Image link', type: 'text', nullable: true, half: true, section: 'Picture' },
  { key: 'imageAuthor', label: 'Photographer', type: 'text', nullable: true, half: true, section: 'Picture' },
  {
    key: 'imageLicense',
    label: 'Licence',
    type: 'text',
    nullable: true,
    half: true,
    section: 'Picture',
    hint: 'For example CC BY-SA 4.0',
  },
  { key: 'imageLicenseUrl', label: 'Licence link', type: 'text', nullable: true, half: true, section: 'Picture' },
  { key: 'imageSourceUrl', label: 'Where the photo came from', type: 'text', nullable: true, half: true, section: 'Picture' },
];
