import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Icon } from './Icon';
import type { IconName } from './Icon';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

const GROUPS: { label?: string; items: NavItem[] }[] = [
  {
    items: [
      { to: '/', label: 'Overview', icon: 'overview', end: true },
      { to: '/orders', label: 'Orders', icon: 'orders' },
    ],
  },
  {
    label: 'People',
    items: [
      { to: '/users', label: 'Users', icon: 'users' },
      { to: '/businesses', label: 'Businesses', icon: 'businesses' },
      { to: '/artisans', label: 'Artisans', icon: 'artisans' },
    ],
  },
  {
    label: 'In the app',
    items: [
      { to: '/stories', label: 'Stories', icon: 'stories' },
      { to: '/destinations', label: 'Places', icon: 'places' },
      { to: '/events', label: 'Events', icon: 'events' },
      { to: '/products', label: 'Products', icon: 'products' },
      { to: '/learning', label: 'Lessons', icon: 'lessons' },
    ],
  },
];

function navClass({ isActive }: { isActive: boolean }): string {
  return `nav-item${isActive ? ' nav-item--active' : ''}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-mark" aria-hidden="true" />
        <span className="sidebar-brand-text">
          <span className="sidebar-title">CodeHills</span>
          <span className="sidebar-subtitle">Admin</span>
        </span>
      </div>
      <div className="imigongo-band" aria-hidden="true" />

      <nav className="sidebar-nav" aria-label="Main">
        {GROUPS.map((group, index) => (
          <div className="nav-group" key={group.label ?? index}>
            {group.label ? <p className="nav-group-label">{group.label}</p> : null}
            {group.items.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {user ? (
        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {initials(user.fullName) || 'A'}
          </span>
          <span className="sidebar-user-text">
            <span className="sidebar-user-name">{user.fullName}</span>
            <span className="sidebar-user-contact">{user.contact}</span>
          </span>
          <button type="button" className="icon-btn icon-btn--on-dark" onClick={logout} aria-label="Sign out" title="Sign out">
            <Icon name="signOut" size={18} />
          </button>
        </div>
      ) : null}
    </aside>
  );
}
