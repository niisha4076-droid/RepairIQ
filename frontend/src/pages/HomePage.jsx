import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BadgeIndianRupee,
  Check,
  Scale,
  Wrench,
} from 'lucide-react';
import ApplianceCard from '../components/ApplianceCard.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import Navbar from '../components/Navbar.jsx';
import { getAppliances, getHealth } from '../services/api.js';

function LoadingAppliances() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      aria-label="Loading appliances"
      aria-busy="true"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          className="min-h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
          aria-hidden="true"
        >
          <div className="size-12 rounded-xl bg-slate-100" />
          <div className="mt-6 h-4 w-2/3 rounded bg-slate-100" />
          <div className="mt-4 h-3 w-full rounded bg-slate-100" />
          <div className="mt-2 h-3 w-5/6 rounded bg-slate-100" />
          <div className="mt-9 h-3 w-full rounded bg-slate-100" />
          <div className="mt-3 h-3 w-4/5 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function ApplianceLoadError({ message, onRetry }) {
  return (
    <div
      className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8"
      role="alert"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertCircle
            className="mt-0.5 shrink-0 text-amber-800"
            size={21}
            aria-hidden="true"
          />
          <div>
            <h3 className="font-semibold text-amber-950">
              Appliances could not be loaded
            </h3>
            <p className="mt-1 max-w-xl text-sm leading-6 text-amber-900/80">
              {message}. Check the backend connection and try again.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900 sm:self-auto"
        >
          <ArrowRight size={15} aria-hidden="true" />
          Retry loading
        </button>
      </div>
    </div>
  );
}

function HomePage({ initialSelectedApplianceId, notice, onStartAssessment }) {
  const [backendStatus, setBackendStatus] = useState('checking');
  const [backendCheck, setBackendCheck] = useState(0);
  const [applianceLoad, setApplianceLoad] = useState({
    status: 'loading',
    items: [],
    error: '',
  });
  const [applianceRetry, setApplianceRetry] = useState(0);
  const [selectedApplianceId, setSelectedApplianceId] = useState(
    initialSelectedApplianceId ?? null,
  );

  useEffect(() => {
    const controller = new AbortController();
    setBackendStatus('checking');

    getHealth({ signal: controller.signal })
      .then(() => setBackendStatus('connected'))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setBackendStatus('disconnected');
        }
      });

    return () => controller.abort();
  }, [backendCheck]);

  useEffect(() => {
    const controller = new AbortController();
    setApplianceLoad({ status: 'loading', items: [], error: '' });

    getAppliances({ signal: controller.signal })
      .then((items) => {
        setApplianceLoad({ status: 'success', items, error: '' });
        setSelectedApplianceId((currentId) =>
          items.some((appliance) => appliance.id === currentId)
            ? currentId
            : null,
        );
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setApplianceLoad({
            status: 'error',
            items: [],
            error: error.message || 'The appliance service is unavailable',
          });
        }
      });

    return () => controller.abort();
  }, [applianceRetry]);

  const selectedAppliance = applianceLoad.items.find(
    (appliance) => appliance.id === selectedApplianceId,
  );

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar
        backendStatus={backendStatus}
        onRetryBackend={() => setBackendCheck((check) => check + 1)}
      />

      <main>
        {notice && (
          <div
            className="mx-auto mt-5 max-w-7xl px-5 sm:px-8 lg:px-10"
            role="status"
          >
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              {notice}
            </p>
          </div>
        )}
        <section
          id="home"
          className="scroll-mt-24 bg-emerald-950 text-white"
          aria-labelledby="hero-heading"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:px-10 lg:py-24">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-700/80 bg-emerald-900/70 px-3 py-1.5 text-xs font-semibold text-emerald-100">
                <Wrench size={14} aria-hidden="true" />
                Thoughtful appliance care
              </p>
              <h1
                id="hero-heading"
                className="mt-7 max-w-xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl"
              >
                Give Your Appliances a Second Life.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-emerald-100/85 sm:text-lg sm:leading-8">
                RepairIQ helps assess appliance faults, estimate repair costs,
                and make informed repair-or-replacement decisions.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#appliances"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Start Assessment
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a
                  href="#appliances"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-emerald-700 px-5 py-3 text-sm font-semibold text-white transition hover:border-emerald-500 hover:bg-emerald-900/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Explore Appliances
                  <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>
              <p className="mt-6 text-xs leading-5 text-emerald-200/75">
                An academic decision-support project. Estimates are
                illustrative, not verified market prices.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-800 bg-emerald-900/55 p-5 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-200">
                RepairIQ helps you
              </p>
              <div className="mt-5 divide-y divide-emerald-800">
                <div className="flex items-center gap-4 py-4 first:pt-0">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-800 text-emerald-100">
                    <Wrench size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-white">
                      Understand possible faults
                    </h2>
                    <p className="mt-1 text-sm leading-5 text-emerald-100/75">
                      Start with the symptoms you notice.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 py-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-800 text-emerald-100">
                    <BadgeIndianRupee size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-white">
                      Explore cost estimates
                    </h2>
                    <p className="mt-1 text-sm leading-5 text-emerald-100/75">
                      Compare illustrative repair and replacement ranges.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 py-4 last:pb-0">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-800 text-emerald-100">
                    <Scale size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-white">
                      Weigh your options
                    </h2>
                    <p className="mt-1 text-sm leading-5 text-emerald-100/75">
                      Make a more informed next-step decision.
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-emerald-800 pt-4 text-xs text-emerald-200">
                <Check size={15} aria-hidden="true" />
                Clear guidance, with assumptions made visible.
              </div>
            </div>
          </div>
        </section>

        <section
          id="appliances"
          className="scroll-mt-24"
          aria-labelledby="appliances-heading"
        >
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="section-eyebrow">Choose where to begin</p>
                <h2
                  id="appliances-heading"
                  className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
                >
                  What needs repair?
                </h2>
                <p className="mt-3 text-base leading-7 text-slate-600">
                  Select an appliance to get started. Appliance details and
                  replacement ranges come directly from the RepairIQ service.
                </p>
              </div>
              {applianceLoad.status === 'success' && (
                <span className="inline-flex items-center gap-2 self-start rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 sm:self-auto">
                  <span className="size-1.5 rounded-full bg-emerald-600" />
                  {applianceLoad.items.length} supported appliances
                </span>
              )}
            </div>

            <div className="mt-9">
              {applianceLoad.status === 'loading' && <LoadingAppliances />}
              {applianceLoad.status === 'error' && (
                <ApplianceLoadError
                  message={applianceLoad.error}
                  onRetry={() =>
                    setApplianceRetry((attempt) => attempt + 1)
                  }
                />
              )}
              {applianceLoad.status === 'success' && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {applianceLoad.items.map((appliance) => (
                      <ApplianceCard
                        key={appliance.id}
                        appliance={appliance}
                        isSelected={selectedApplianceId === appliance.id}
                        onSelect={setSelectedApplianceId}
                      />
                    ))}
                  </div>
                  {selectedAppliance && (
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p
                        className="flex items-center gap-2 text-sm font-medium text-emerald-800"
                        role="status"
                        aria-live="polite"
                      >
                        <Check size={17} aria-hidden="true" />
                        {selectedAppliance.name} selected.
                      </p>
                      <button
                        type="button"
                        onClick={() => onStartAssessment(selectedAppliance)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:self-auto"
                      >
                        Continue to assessment
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        <HowItWorks />
      </main>

      <footer className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-900 text-emerald-50">
              <Wrench size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold tracking-tight text-slate-950">RepairIQ</p>
              <p className="text-xs text-slate-500">
                Repair smarter. Replace less.
              </p>
            </div>
          </div>
          <p className="max-w-2xl text-xs leading-5 text-slate-500 md:text-right">
            Academic project disclaimer: Repair and replacement estimates are
            illustrative and do not replace a qualified professional
            inspection.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
