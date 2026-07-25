import { Outlet } from 'react-router';
import Navbar from './Navbar';
import Footer from './Footer';

/**
 * Shared layout. Navbar is `fixed` h-16, so the content slot owns the
 * offset via pt-16. Full-bleed hero sections opt out inside the page
 * (e.g. with -mt-16), not by removing this offset.
 */
export default function Layout() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-ink text-paper">
      <Navbar />
      <main className="flex-1 pt-16">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
