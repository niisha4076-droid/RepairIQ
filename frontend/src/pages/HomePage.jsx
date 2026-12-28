import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BadgeIndianRupee,
  Check,
  CircleHelp,
  ClipboardCheck,
  Droplets,
  Fan,
  Refrigerator,
  ShieldCheck,
  Tv,
  WashingMachine,
  Wrench,
} from 'lucide-react';
import ApplianceCard from '../components/ApplianceCard.jsx';
import BackendStatus from '../components/BackendStatus.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import Navbar from '../components/Navbar.jsx';
import { getAppliances, getHealth } from '../services/api.js';

const applianceIllustrations = [
  { Icon: Fan, label: 'Ceiling fan', position: 'left-4 top-8 rotate-[-5deg]' },
  { Icon: WashingMachine, label: 'Washing machine', position: 'right-2 top-1 rotate-[4deg]' },
  { Icon: Refrigerator, label: 'Refrigerator', position: 'left-10 bottom-5 rotate-[3deg]' },
  { Icon: Droplets, label: 'Water purifier', position: 'right-0 bottom-8 rotate-[-4deg]' },
  { Icon: Tv, label: 'Television', position: 'left-[42%] top-[42%] rotate-[2deg]' },
];

function ApplianceLoadError({ message, onRetry }) {
  return (
    <div
      className="surface-card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <CircleHelp className="mt-0.5 shrink-0 text-amber-800" size={22} aria-hidden="true" />
        <div>
          <h3 className="font-bold text-slate-950">Appliances could not be loaded</h3>
          <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
            {message}. Check the backend connection and try again.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:self-auto"
      >
        Try again <ArrowRight size={16} aria-hidden="true" />
      </button>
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
        if (error.name !== 'AbortError') setBackendStatus('disconnected');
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
          items.some((appliance) => appliance.id === currentId) ? currentId : null,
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
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar
        backendStatus={backendStatus}
        onRetryBackend={() => setBackendCheck((check) => check + 1)}
      />

      <main>
        {notice && (
          <div className="mx-auto max-w-7xl px-5 pt-5 sm:px-8 lg:px-10" role="status">
            <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              {notice}
            </p>
          </div>
        )}

        <section id="home" className="scroll-mt-24 px-4 pt-5 sm:px-8 sm:pt-8 lg:px-10">
          <div className="hero-panel mx-auto grid max-w-7xl items-center gap-10 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:px-14 lg:py-16">
            <div className="relative z-10 max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3.5 py-2 text-xs font-bold tracking-wide text-emerald-800">
                <Wrench size={14} aria-hidden="true" />
                Thoughtful appliance care
              </span>
              <h1 className="display-heading mt-6 max-w-xl text-4xl font-semibold leading-[1.08] text-slate-950 sm:text-5xl lg:text-6xl">
                Give Your Appliances a Second Life.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                Identify possible faults, explore illustrative repair costs and
                make a more informed repair-versus-replacement decision.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#appliances"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(72,33,45,0.2)] hover:-translate-y-0.5 hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  Start assessment <ArrowRight size={17} aria-hidden="true" />
                </a>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/75 px-5 py-3 text-sm font-bold text-slate-800 hover:border-emerald-600 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  How it works <ArrowDown size={16} aria-hidden="true" />
                </a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={15} className="text-emerald-700" aria-hidden="true" />
                  Safety-first guidance
                </span>
                <span className="inline-flex items-center gap-2">
                  <ClipboardCheck size={15} className="text-emerald-700" aria-hidden="true" />
                  Assumptions made visible
                </span>
              </div>
            </div>

            <div className="relative mx-auto h-[310px] w-full max-w-[500px] sm:h-[390px]" aria-label="Illustrations of supported household appliances">
              <div className="absolute left-1/2 top-1/2 grid size-40 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-emerald-100/70 sm:size-52">
                <div className="grid size-28 place-items-center rounded-full border border-emerald-200 bg-white text-emerald-800 shadow-[0_18px_50px_rgba(72,33,45,0.1)] sm:size-36">
                  <Wrench size={43} strokeWidth={1.4} aria-hidden="true" />
                </div>
              </div>
              {applianceIllustrations.map(({ Icon, label, position }) => (
                <div
                  key={label}
                  className={`hero-visual-tile absolute ${position} grid size-[74px] place-items-center rounded-2xl text-emerald-800 sm:size-[92px] sm:rounded-3xl`}
                  aria-label={label}
                  title={label}
                >
                  <Icon size={28} strokeWidth={1.55} aria-hidden="true" />
                  <span className="sr-only">{label}</span>
                </div>
              ))}
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs font-semibold tracking-wide text-slate-600">
                Five supported appliance types
              </span>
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
                  className="display-heading mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
                >
                  What needs attention?
                </h2>
                <p className="mt-3 text-base leading-7 text-slate-600">
                  Select an appliance to start. Appliance details and
                  replacement ranges come directly from the RepairIQ service.
                </p>
              </div>
              {applianceLoad.status === 'success' && (
                <span className="inline-flex items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 sm:self-auto">
                  <span className="size-2 rounded-full bg-emerald-600" />
                  {applianceLoad.items.length} supported appliances
                </span>
              )}
            </div>

            <div className="mt-9">
              {applianceLoad.status === 'loading' && (
                <div
                  className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
                  aria-label="Loading appliances"
                  aria-busy="true"
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <div key={index} className="surface-card min-h-72 animate-pulse p-5" aria-hidden="true">
                      <div className="size-14 rounded-2xl bg-slate-200" />
                      <div className="mt-6 h-4 w-2/3 rounded bg-slate-200" />
                      <div className="mt-4 h-3 w-full rounded bg-slate-200" />
                      <div className="mt-2 h-3 w-5/6 rounded bg-slate-200" />
                    </div>
                  ))}
                </div>
              )}
              {applianceLoad.status === 'error' && (
                <ApplianceLoadError
                  message={applianceLoad.error}
                  onRetry={() => setApplianceRetry((attempt) => attempt + 1)}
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
                    <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                      <p
                        className="flex items-center gap-2 text-sm font-bold text-emerald-900"
                        role="status"
                        aria-live="polite"
                      >
                        <Check size={17} aria-hidden="true" />
                        {selectedAppliance.name} selected
                      </p>
                      <button
                        type="button"
                        onClick={() => onStartAssessment(selectedAppliance)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                      >
                        Continue to assessment <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        <HowItWorks />

        <section id="why-repair" className="scroll-mt-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-10">
            <div>
              <p className="section-eyebrow">Why RepairIQ</p>
              <h2 className="display-heading mt-3 max-w-lg text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                Make the next decision with more context.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                A repair may extend an appliance’s useful life. RepairIQ brings
                fault matches and cost information together while keeping
                uncertainty, safety, and professional verification in view.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <article className="surface-card p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
                  <Wrench size={21} aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-bold text-slate-950">Understand possible causes</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Explore symptom matches as decision support, not a confirmed diagnosis.
                </p>
              </article>
              <article className="surface-card p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
                  <BadgeIndianRupee size={21} aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-bold text-slate-950">Compare illustrative costs</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Review available repair and replacement ranges, then verify them with a technician.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="px-5 pb-16 sm:px-8 sm:pb-20 lg:px-10">
          <div className="result-accent mx-auto flex max-w-7xl flex-col gap-6 rounded-[2rem] px-6 py-8 shadow-[0_18px_45px_rgba(72,33,45,0.18)] sm:px-10 sm:py-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-100">
                Start with what you know
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Take a thoughtful look at your appliance.
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/75">
                Your assessment can continue even when repairability details are unknown.
              </p>
            </div>
            <a
              href="#appliances"
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-950 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Choose an appliance <ArrowRight size={17} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white/75">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div className="flex items-center gap-3">
            <span className="brand-mark"><Wrench size={18} aria-hidden="true" /></span>
            <div>
              <p className="font-bold tracking-tight text-slate-950">RepairIQ</p>
              <p className="text-xs text-slate-600">Repair smarter. Replace less.</p>
            </div>
          </div>
          <p className="max-w-2xl text-xs leading-5 text-slate-600 md:text-right">
            Academic decision-support project. Repair and replacement estimates
            are illustrative and do not replace a qualified professional inspection.
          </p>
          <div className="md:hidden">
            <BackendStatus status={backendStatus} onRetry={() => setBackendCheck((check) => check + 1)} />
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
