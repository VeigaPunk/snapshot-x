import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import UtcClock from './UtcClock';
import { useAuth } from '@/hooks/useAuth';
import { LOGIN_PATH } from '@/const';

const LINKS = [
  { to: '/explore', label: 'Explore' },
  { to: '/import', label: 'How it works' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user, isLoading, logout } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 h-16 bg-ink/80 backdrop-blur-md border-b transition-colors duration-300 ${
        scrolled ? 'border-ink-line' : 'border-transparent'
      }`}
    >
      <div className="mx-auto max-w-[1200px] h-full px-6 lg:px-12 flex items-center justify-between gap-6">
        {/* Left: logo */}
        <Link to="/" className="font-display font-bold text-xl tracking-tight text-paper shrink-0">
          snapshot<span className="text-signal">.</span>
        </Link>

        {/* Center: links */}
        <nav className="hidden md:flex items-center gap-8">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav-link">
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Right */}
        <div className="hidden md:flex items-center gap-5">
          <UtcClock showDot={scrolled} />
          {isLoading ? (
            <span className="font-mono text-[13px] text-paper-dim">…</span>
          ) : user ? (
            <span className="flex items-center gap-3">
              <span className="font-mono text-[13px] text-paper">{user.name ?? 'archivist'}</span>
              <button onClick={() => logout()} className="font-mono text-[13px] text-paper-dim hover:text-signal transition-colors">
                Sign out
              </button>
            </span>
          ) : (
            <Link to={LOGIN_PATH} className="font-mono text-[13px] text-paper-dim hover:text-signal transition-colors">
              Sign in
            </Link>
          )}
          <Link
            to="/import"
            className="rounded-lg bg-signal text-ink font-semibold text-sm px-4 py-2 transition hover:brightness-110 hover:scale-[1.02] active:scale-[0.97]"
          >
            Create snapshot
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-paper p-2"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 top-16 bg-ink md:hidden flex flex-col px-6 pt-10 gap-6"
          >
            {LINKS.map((l, i) => (
              <motion.div
                key={l.to}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * i, duration: 0.4 }}
              >
                <NavLink
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="font-display font-bold text-3xl text-paper"
                >
                  {l.label}
                </NavLink>
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.4 }}
              className="flex flex-col gap-4 pt-6 border-t border-ink-line"
            >
              {isLoading ? (
                <span className="font-mono text-sm text-paper-dim">…</span>
              ) : user ? (
                <button onClick={() => { logout(); setOpen(false); }} className="font-mono text-sm text-paper text-left">
                  Sign out ({user.name ?? 'archivist'})
                </button>
              ) : (
                <Link to={LOGIN_PATH} onClick={() => setOpen(false)} className="font-mono text-sm text-paper-dim">
                  Sign in
                </Link>
              )}
              <Link
                to="/import"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-signal text-ink font-semibold text-sm px-4 py-3 text-center"
              >
                Create snapshot
              </Link>
              <UtcClock />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
