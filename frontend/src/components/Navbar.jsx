import { ArrowRight, Wrench } from 'lucide-react';
import BackendStatus from './BackendStatus.jsx';

function Navbar({ backendStatus, onRetryBackend }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3.5 sm:px-8 lg:px-10">
        <a
          href="#home"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
          aria-label="RepairIQ home"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-900 text-emerald-50">
            <Wrench size={19} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-bold leading-tight tracking-tight text-slate-950">
              RepairIQ
            </span>
            <span className="text-[10px] leading-4 text-slate-500 sm:text-[11px]">
              Repair smarter. Replace less.
            </span>
          </span>
        </a>

        <nav
          aria-label="Main navigation"
          className="order-3 flex w-full items-center gap-5 text-sm font-medium text-slate-600 sm:order-none sm:w-auto sm:gap-7"
        >
          <a className="nav-link" href="#home">
            Home
          </a>
          <a className="nav-link" href="#how-it-works">
            About
          </a>
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:ml-0 sm:gap-3">
          <BackendStatus status={backendStatus} onRetry={onRetryBackend} />
          <a
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:px-4 sm:text-sm"
            href="#appliances"
          >
            Start Assessment
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
