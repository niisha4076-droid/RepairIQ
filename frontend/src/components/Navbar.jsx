import { useState } from 'react';
import { ArrowRight, Menu, X, Wrench } from 'lucide-react';
import BackendStatus from './BackendStatus.jsx';

function Navbar({ backendStatus, onRetryBackend }) {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header sticky top-0 z-30">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-3.5 sm:px-8 lg:px-10">
        <a
          href="#home"
          onClick={closeMenu}
          className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
          aria-label="RepairIQ home"
        >
          <span className="brand-mark">
            <Wrench size={19} strokeWidth={2} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-bold leading-tight tracking-tight text-slate-950">
              RepairIQ
            </span>
            <span className="text-[10px] leading-4 text-slate-600 sm:text-[11px]">
              Repair smarter. Replace less.
            </span>
          </span>
        </a>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex"
        >
          <a className="nav-link" href="#home">
            Home
          </a>
          <a className="nav-link" href="#appliances">
            Appliances
          </a>
          <a className="nav-link" href="#how-it-works">
            How it works
          </a>
          <a className="nav-link" href="#why-repair">
            Why RepairIQ
          </a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <BackendStatus status={backendStatus} onRetry={onRetryBackend} />
          <a
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            href="#appliances"
          >
            Start assessment
            <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:border-emerald-700 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 md:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-navigation" className="mobile-nav-panel md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="mx-auto grid max-w-7xl gap-1 px-5 py-4 sm:px-8"
          >
            <a className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-slate-100" href="#home" onClick={closeMenu}>
              Home
            </a>
            <a className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-slate-100" href="#appliances" onClick={closeMenu}>
              Appliances
            </a>
            <a className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-slate-100" href="#how-it-works" onClick={closeMenu}>
              How it works
            </a>
            <a className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-slate-100" href="#why-repair" onClick={closeMenu}>
              Why RepairIQ
            </a>
            <div className="mt-3 flex justify-end border-t border-slate-200 pt-4">
              <a
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-950"
                href="#appliances"
                onClick={closeMenu}
              >
                Start assessment <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
