import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Bell, Gift, Home, Menu, Moon, Snowflake, Sun, X } from 'lucide-react';
import { Landing } from './pages/Landing.jsx';
import { Organizer } from './pages/Organizer.jsx';
import { Participant } from './pages/Participant.jsx';
import { CreateEvent } from './pages/CreateEvent.jsx';
import { Wishlist } from './pages/Wishlist.jsx';
import { Restrictions } from './pages/Restrictions.jsx';
import { Reveal } from './pages/Reveal.jsx';
import { GiftTracking } from './pages/GiftTracking.jsx';
import { JoinEvent } from './pages/JoinEvent.jsx';
import { GiftCompass } from './pages/GiftCompass.jsx';
import { Dashboard } from './pages/Dashboard.jsx';
import { Messages } from './pages/Messages.jsx';
import { Notifications } from './pages/Notifications.jsx';
import { ChristmasCursor } from './components/ChristmasCursor.jsx';
import { Snowfall } from './components/Snowfall.jsx';

const links = [
  ['/', 'Home', true],
  ['/dashboard', 'My events', false],
  ['/participant', 'My exchange', false],
  ['/organizer', 'Organizer', false]
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'n1',
    type: 'draw',
    title: 'Draw ready to reveal',
    body: 'Your Secret Santa match is sealed and ready. Open Reveal to unwrap your mission.',
    time: 'Today · 1:20 PM',
    read: false,
    to: '/reveal'
  },
  {
    id: 'n2',
    type: 'message',
    title: 'New anonymous message from your Santa',
    body: '"Quick question — do you prefer sweet or savoury snacks?"',
    time: 'Yesterday · 7:10 PM',
    read: false,
    to: '/messages'
  },
  {
    id: 'n3',
    type: 'wishlist',
    title: 'Wishlist preferences updated',
    body: 'Remember to add Please-avoid items so your Santa skips things you already own.',
    time: '2 days ago',
    read: true,
    to: '/wishlist'
  },
  {
    id: 'n4',
    type: 'reminder',
    title: 'Exchange deadline: 24 Dec 2026',
    body: 'Keep shipping time in mind for friends in different cities.',
    time: '3 days ago',
    read: true,
    to: '/tracking'
  }
];

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('sss-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'dark';
}

export default function App() {
  const [eventName, setEventName] = useState('Winter Friends Exchange');
  const [eventId, setEventId] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [theme, setTheme] = useState(getInitialTheme);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b1022' : '#b91c2b');
    try {
      localStorage.setItem('sss-theme', theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > (isHome ? 520 : 14));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHome]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  const addNotification = ({ type, title, body, to }) => {
    setNotifications(prev => [
      { id: `n-${Date.now()}`, type, title, body, time: 'Just now', read: false, to },
      ...prev
    ]);
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <div className={`app-shell ${isHome ? 'is-home-route' : 'is-inner-route'}`}>
      <div className="bg-atmosphere" aria-hidden="true">
        <span className="bg-orb bg-orb-1" />
        <span className="bg-orb bg-orb-2" />
        <span className="bg-orb bg-orb-3" />
      </div>
      <Snowfall />
      <ChristmasCursor theme={theme} />

      <header className={`topbar ${scrolled ? 'is-scrolled' : ''} ${isHome && !scrolled ? 'is-over-night' : ''}`}>
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="Secret Santa, Sorted home">
            <span className="brand-icon">
              <Gift size={18} strokeWidth={2.2} />
            </span>
            <span className="brand-wordmark">
              Secret Santa, <em>Sorted</em>
            </span>
          </Link>

          <nav className={isMenuOpen ? 'nav-open' : ''} onClick={() => setIsMenuOpen(false)}>
            {links.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {to === '/' && <Home size={14} />}
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <Link
              to="/notifications"
              className="theme-toggle notif-bell"
              aria-label={`Notifications (${unreadCount} unread)`}
              title="Notification Centre"
            >
              <Bell size={16} />
              {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
            </Link>
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <span className="event-pill" title={eventName}>
              <Snowflake size={12} />
              <span>{eventName}</span>
            </span>
            <Link className="btn primary topbar-create" to="/create">
              Create exchange
            </Link>
          </div>

          <div className="mobile-controls">
            <Link
              to="/notifications"
              className="theme-toggle notif-bell"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell size={16} />
              {unreadCount > 0 && <span className="bell-badge">{unreadCount}</span>}
            </Link>
            <button
              type="button"
              className="theme-toggle theme-toggle-mobile"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              className="menu-button"
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(v => !v)}
            >
              {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
              <span>{isMenuOpen ? 'Close' : 'Menu'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className={isHome ? 'main-home' : 'main-inner'}>
        <Routes>
          <Route path="/" element={<Landing theme={theme} />} />
          <Route path="/dashboard" element={<Dashboard eventName={eventName} eventId={eventId} />} />
          <Route
            path="/organizer"
            element={<Organizer eventName={eventName} eventId={eventId} onNotify={addNotification} />}
          />
          <Route path="/participant" element={<Participant eventName={eventName} eventId={eventId} />} />
          <Route
            path="/create"
            element={
              <CreateEvent
                onCreate={(name, id) => {
                  setEventName(name);
                  if (id) setEventId(id);
                  addNotification({
                    type: 'invite',
                    title: `Exchange "${name}" created`,
                    body: 'Share the invite link so friends in every city can join.',
                    to: '/organizer'
                  });
                }}
              />
            }
          />
          <Route path="/join" element={<JoinEvent />} />
          <Route path="/join/:eventId" element={<JoinEvent />} />
          <Route path="/wishlist" element={<Wishlist eventId={eventId} />} />
          <Route path="/restrictions" element={<Restrictions eventId={eventId} />} />
          <Route path="/reveal" element={<Reveal eventName={eventName} eventId={eventId} />} />
          <Route path="/gift-compass" element={<GiftCompass eventName={eventName} eventId={eventId} />} />
          <Route path="/tracking" element={<GiftTracking eventId={eventId} />} />
          <Route
            path="/messages"
            element={<Messages eventName={eventName} onNotify={addNotification} />}
          />
          <Route
            path="/notifications"
            element={<Notifications items={notifications} onMarkAllRead={markAllRead} />}
          />
        </Routes>
      </main>

      <footer>
        <div className="footer-inner">
          <Link to="/" className="footer-brand">
            <Snowflake size={13} />
            Secret Santa, Sorted
          </Link>
          <span className="footer-sep" aria-hidden="true">·</span>
          <span>Made for friends near &amp; far</span>
          <span className="footer-sep" aria-hidden="true">·</span>
          <b>Private by design</b>
          <span className="footer-sep" aria-hidden="true">·</span>
          <span className="footer-credit">Designed by <strong>MergeConflict</strong></span>
        </div>
      </footer>
    </div>
  );
}
