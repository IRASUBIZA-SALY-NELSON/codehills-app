import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';

const PAGE_META: Record<string, { title: string; description: string }> = {
  '/': { title: 'Overview', description: 'What needs your attention, and how the app is doing.' },
  '/orders': {
    title: 'Orders',
    description: 'Pre-order requests from the app. Confirm availability by email, then move each order along.',
  },
  '/users': { title: 'Users', description: 'Everyone with a CodeHills account.' },
  '/businesses': { title: 'Businesses', description: 'Businesses that users created in the app.' },
  '/artisans': { title: 'Artisans', description: 'The makers behind the products in the shop.' },
  '/stories': { title: 'Stories', description: 'Cultural stories in the app. Each order unlocks one.' },
  '/destinations': { title: 'Places', description: 'Places on the map, with directions, sources and photo credits.' },
  '/events': { title: 'Events', description: 'Events listed in the app, soonest first.' },
  '/products': { title: 'Products', description: 'Handmade products customers can pre-order.' },
  '/learning': { title: 'Lessons', description: 'Short lessons shown in the business toolkit once published.' },
};

export default function Layout() {
  const { pathname } = useLocation();
  const meta = PAGE_META[pathname] ?? { title: 'Admin', description: '' };

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <header className="page-header">
          <h1 className="page-title">{meta.title}</h1>
          {meta.description ? <p className="page-description">{meta.description}</p> : null}
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
