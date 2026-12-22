import { Badge } from '../components/Badge';
import type { Destination } from '../api/types';
import { CollectionPage } from './collections/CollectionPage';
import type { CollectionConfig } from './collections/CollectionPage';
import { IMAGE_FIELDS } from './collections/imageFields';

const config: CollectionConfig<Destination> = {
  collection: 'destinations',
  itemLabel: 'Place',
  publishKey: 'isPublished',
  columns: [
    {
      key: 'name',
      header: 'Place',
      render: (row) => (
        <span className="cell-stack">
          <span>{row.name}</span>
          {row.nameRw ? <span className="cell-sub">{row.nameRw}</span> : null}
        </span>
      ),
    },
    { key: 'category', header: 'Category', render: (row) => <Badge value={row.category} tone="neutral" /> },
    {
      key: 'district',
      header: 'Area',
      render: (row) =>
        [row.district, row.province].filter(Boolean).join(', ') || <span className="cell-sub">Not set</span>,
    },
  ],
  fields: [
    { key: 'name', label: 'Name', type: 'text', half: true, section: 'About the place' },
    { key: 'nameRw', label: 'Name in Kinyarwanda', type: 'text', nullable: true, half: true, section: 'About the place' },
    {
      key: 'category',
      label: 'Category',
      type: 'select',
      half: true,
      section: 'About the place',
      options: ['Nature', 'Lakes', 'Culture', 'City'],
    },
    {
      key: 'summary',
      label: 'Short summary',
      type: 'textarea',
      section: 'About the place',
      hint: 'One or two sentences shown on the place card.',
    },
    { key: 'description', label: 'Full description', type: 'textarea', section: 'About the place' },

    { key: 'district', label: 'District', type: 'text', nullable: true, half: true, section: 'Where' },
    { key: 'province', label: 'Province', type: 'text', nullable: true, half: true, section: 'Where' },
    { key: 'latitude', label: 'Latitude', type: 'number', half: true, section: 'Where' },
    { key: 'longitude', label: 'Longitude', type: 'number', half: true, section: 'Where' },
    { key: 'howToGetThere', label: 'How to get there', type: 'textarea', nullable: true, section: 'Where' },
    { key: 'bestTime', label: 'Best time to visit', type: 'text', nullable: true, section: 'Where' },

    { key: 'officialUrl', label: 'Official website', type: 'text', nullable: true, section: 'Links' },
    {
      key: 'sources',
      label: 'Sources',
      type: 'stringlist',
      section: 'Links',
      hint: 'Links used to check the details, one per line.',
    },

    ...IMAGE_FIELDS,

    { key: 'isPublished', label: 'Show this place in the app', type: 'boolean', section: 'Visibility' },
  ],
};

export default function Destinations() {
  return <CollectionPage config={config} />;
}
