import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { assessAppliance } from '../services/api.js';

const MAX_EXPECTED_LIFESPAN_YEARS = 100;

const conditionOptions = [
  ['excellent', 'Excellent'],
  ['good', 'Good'],
  ['fair', 'Fair'],
  ['poor', 'Poor'],
];

function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-red-700" role="alert">
      {children}
    </p>
  );
}

function AssessmentPage({
  appliance,
  initialValues,
  onBack,
  onSubmitResult,
}) {
  const [brand, setBrand] = useState(initialValues?.brand ?? '');
  const [age, setAge] = useState(
    initialValues?.applianceAgeYears?.toString() ?? '',
  );
  const [expectedLifespan, setExpectedLifespan] = useState(
    initialValues?.expectedLifespanYears?.toString() ??
      appliance.typical_lifespan_years?.toString() ??
      '',
  );
  const [lifespanApplianceId, setLifespanApplianceId] = useState(appliance.id);
  const [condition, setCondition] = useState(
    initialValues?.applianceCondition ?? 'good',
  );
  const [symptoms, setSymptoms] = useState(initialValues?.symptoms ?? '');
  const [safetyConcern, setSafetyConcern] = useState(
    initialValues?.safetyConcern ?? false,
  );
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (appliance.id !== lifespanApplianceId) {
      setExpectedLifespan(
        appliance.typical_lifespan_years?.toString() ?? '',
      );
      setLifespanApplianceId(appliance.id);
    }
  }, [
    appliance.id,
    appliance.typical_lifespan_years,
    lifespanApplianceId,
  ]);

  async function handleSubmit(event) {
    event.preventDefault();
    const ageValue = age.trim() === '' ? Number.NaN : Number(age);
    const lifespanValue =
      expectedLifespan.trim() === '' ? Number.NaN : Number(expectedLifespan);
    const nextErrors = {};

    if (!Number.isFinite(ageValue) || ageValue < 0) {
      nextErrors.age = 'Enter a valid age of 0 years or more.';
    }
    if (
      !Number.isFinite(lifespanValue) ||
      lifespanValue <= 0 ||
      lifespanValue > MAX_EXPECTED_LIFESPAN_YEARS
    ) {
      nextErrors.lifespan =
        `Enter an expected lifespan greater than 0 and no more than ${MAX_EXPECTED_LIFESPAN_YEARS} years.`;
    }
    if (!symptoms.trim()) {
      nextErrors.symptoms = 'Describe at least one symptom to continue.';
    }
    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      appliance_id: appliance.id,
      symptoms: symptoms.trim(),
      appliance_age_years: ageValue,
      expected_lifespan_years: lifespanValue,
      appliance_condition: condition,
      safety_concern: safetyConcern,
    };

    setSubmitting(true);
    try {
      const assessment = await assessAppliance(payload);
      onSubmitResult({
        assessment,
        submission: {
          brand: brand.trim(),
          applianceAgeYears: ageValue,
          expectedLifespanYears: lifespanValue,
          applianceCondition: condition,
          symptoms: symptoms.trim(),
          safetyConcern,
        },
      });
    } catch (error) {
      setSubmitError(error.message || 'The assessment could not be completed.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'form-control mt-2 min-h-12 w-full rounded-xl border px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:ring-0';

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="site-header sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8 lg:px-10">
          <a
            href="#assessment"
            className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
            aria-label="RepairIQ assessment"
          >
            <span className="brand-mark">
              <Wrench size={19} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-bold leading-tight tracking-tight text-slate-950">
                RepairIQ
              </span>
              <span className="text-[11px] leading-4 text-slate-500">
                Repair smarter. Replace less.
              </span>
            </span>
          </a>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Back to home</span>
            <span className="sm:hidden">Back</span>
          </button>
        </div>
      </header>

      <main
          id="assessment"
          className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12"
        >
          <div className="mb-7 max-w-3xl">
            <p className="section-eyebrow">Appliance assessment</p>
            <h1 className="display-heading mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              Tell us what’s going on
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Share what you know. Unknown repair details are okay; we won’t
              guess or turn them into zero scores.
            </p>
          </div>

          <div className="surface-card mb-5 flex flex-wrap items-center gap-4 rounded-3xl p-4 sm:px-6 sm:py-5">
            <span className="brand-mark">
              <Wrench size={19} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                Selected appliance
              </p>
              <p className="mt-1 truncate text-base font-bold text-slate-950">
                {appliance.name}
              </p>
            </div>
            <div className="border-l border-slate-200 pl-4">
              <p className="text-xs text-slate-500">Assessment lifespan</p>
              <p className="mt-1 text-sm font-bold text-slate-800">
                {expectedLifespan
                  ? `${expectedLifespan} years`
                  : 'Not set'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <section
              className="surface-card rounded-3xl p-5 sm:p-7"
              aria-labelledby="appliance-info-heading"
            >
              <div className="mb-5">
                <p className="section-eyebrow">01 · Appliance</p>
                <h2
                  id="appliance-info-heading"
                  className="mt-1 text-xl font-semibold text-slate-950"
                >
                  Appliance information
                </h2>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="appliance-name"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Selected appliance
                  </label>
                  <input
                    id="appliance-name"
                    className={`${inputClass} bg-slate-50`}
                    value={appliance.name}
                    readOnly
                  />
                </div>
                <div>
                  <label
                    htmlFor="brand"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Brand <span className="font-normal text-slate-500">(optional)</span>
                  </label>
                  <input
                    id="brand"
                    className={inputClass}
                    value={brand}
                    onChange={(event) => setBrand(event.target.value)}
                    autoComplete="organization"
                    placeholder="e.g. brand name"
                  />
                </div>
                <div>
                  <label
                    htmlFor="age"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Appliance age (years)
                  </label>
                  <input
                    id="age"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    className={inputClass}
                    value={age}
                    onChange={(event) => setAge(event.target.value)}
                    aria-invalid={Boolean(errors.age)}
                    aria-describedby={errors.age ? 'age-error' : undefined}
                  />
                  <FieldError id="age-error">{errors.age}</FieldError>
                </div>
                <div>
                  <label
                    htmlFor="lifespan"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Expected lifespan (years)
                  </label>
                  <input
                    id="lifespan"
                    type="number"
                    min="0"
                    max={MAX_EXPECTED_LIFESPAN_YEARS}
                    step="any"
                    inputMode="decimal"
                    className={inputClass}
                    value={expectedLifespan}
                    onChange={(event) =>
                      setExpectedLifespan(event.target.value)
                    }
                    aria-required="true"
                    aria-invalid={Boolean(errors.lifespan)}
                    aria-describedby={`lifespan-hint${errors.lifespan ? ' lifespan-error' : ''}`}
                  />
                  <p
                    id="lifespan-hint"
                    className="mt-1.5 text-xs leading-5 text-slate-500"
                  >
                    Enter the estimated useful life of your appliance. This is
                    different from its warranty period.
                  </p>
                  <FieldError id="lifespan-error">{errors.lifespan}</FieldError>
                </div>
                <div>
                  <label
                    htmlFor="condition"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Appliance condition
                  </label>
                  <select
                    id="condition"
                    className={inputClass}
                    value={condition}
                    onChange={(event) => setCondition(event.target.value)}
                  >
                    {conditionOptions.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section
              className="surface-card rounded-3xl p-5 sm:p-7"
              aria-labelledby="symptoms-heading"
            >
              <div className="mb-5">
                <p className="section-eyebrow">02 · Fault</p>
                <h2
                  id="symptoms-heading"
                  className="mt-1 text-xl font-semibold text-slate-950"
                >
                  Describe the symptoms
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Use your own words. Include when it happens, any sounds, and
                  what you have noticed.
                </p>
              </div>
              <label
                htmlFor="symptoms"
                className="text-sm font-semibold text-slate-800"
              >
                What’s the problem? <span className="text-red-700">*</span>
              </label>
              <textarea
                id="symptoms"
                rows="4"
                maxLength="2000"
                className={`${inputClass} min-h-32 resize-y`}
                placeholder="For example: The appliance hums but does not start, and this began yesterday."
                value={symptoms}
                onChange={(event) => setSymptoms(event.target.value)}
                aria-required="true"
                aria-invalid={Boolean(errors.symptoms)}
                aria-describedby={`symptom-hints${errors.symptoms ? ' symptoms-error' : ''}`}
              />
              <FieldError id="symptoms-error">{errors.symptoms}</FieldError>
              <p id="symptom-hints" className="mt-2 text-xs leading-5 text-slate-500">
                Helpful details: unusual noise, leaks, slow operation, error
                lights, when the issue started, or whether it happens every
                time.
              </p>
            </section>

            <section
              className="surface-card rounded-3xl p-5 sm:p-7"
              aria-labelledby="repairability-heading"
            >
              <div className="mb-5">
                <p className="section-eyebrow">03 · Repairability</p>
                <h2
                  id="repairability-heading"
                  className="mt-1 text-xl font-semibold text-slate-950"
                >
                  Repairability information
                </h2>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h3 className="font-semibold text-amber-950">
                  Insufficient verified data
                </h3>
                <p className="mt-1 text-sm leading-6 text-amber-900">
                  RepairIQ does not yet have verified repairability information
                  for this appliance. A reliable score cannot be calculated
                  without verified data, so unknown criteria are not estimated
                  or treated as zero.
                </p>
              </div>
            </section>

            <section
              className="rounded-3xl border border-amber-200 bg-amber-50 p-5 shadow-[0_8px_24px_rgba(53,42,43,0.04)] sm:p-7"
              aria-labelledby="safety-heading"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="mt-0.5 shrink-0 text-amber-800"
                  size={21}
                  aria-hidden="true"
                />
                <div>
                  <p className="section-eyebrow">04 · Safety</p>
                  <h2
                    id="safety-heading"
                    className="mt-1 text-lg font-semibold text-amber-950"
                  >
                    Any immediate safety concern?
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-amber-900">
                    For example: smoke, sparks, a burning smell, electric
                    shock, or exposed wiring.
                  </p>
                </div>
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-white p-4 text-sm font-medium leading-6 text-slate-800">
                <input
                  type="checkbox"
                  checked={safetyConcern}
                  onChange={(event) => setSafetyConcern(event.target.checked)}
                  className="mt-1 size-4 accent-emerald-800"
                />
                Yes, there is an immediate safety concern.
              </label>
              <p className="mt-3 text-xs leading-5 text-amber-900">
                If you see smoke, sparks, or exposed wiring, stop using the
                appliance and contact a qualified technician.
              </p>
            </section>

            {submitError && (
              <div
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-900"
                role="alert"
              >
                <AlertCircle
                  className="mt-0.5 shrink-0"
                  size={19}
                  aria-hidden="true"
                />
                <p>{submitError}</p>
              </div>
            )}

            <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-600">
              Repair and replacement cost estimates are illustrative only.
              Actual costs depend on the model, parts, location, and labor;
              have them verified by a qualified technician.
            </p>

            <div className="flex flex-col-reverse gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4 sm:flex-row sm:justify-between sm:p-5">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to home
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-wait disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="animate-spin" size={17} aria-hidden="true" />
                    Assessing…
                  </>
                ) : (
                  <>
                    Get assessment
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
      </main>
    </div>
  );
}

export default AssessmentPage;
