import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeIndianRupee,
  CheckCircle2,
  Printer,
  ShieldAlert,
  Wrench,
} from 'lucide-react';

const REPAIRABILITY_CRITERIA = [
  { key: 'spare_part_availability', label: 'Spare part availability' },
  { key: 'ease_of_repair', label: 'Ease of repair' },
  { key: 'spare_part_affordability', label: 'Spare part affordability' },
  { key: 'repair_documentation', label: 'Repair documentation' },
  { key: 'service_accessibility', label: 'Service accessibility' },
  { key: 'long_term_support', label: 'Long-term support' },
];

const moneyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const decisionLabels = {
  repair: 'Repair',
  replace: 'Consider replacement',
  professional_assessment: 'Professional assessment required',
};

const conditionLabels = {
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function number(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function boundedNumber(value, minimum, maximum) {
  const parsed = number(value);
  return parsed !== null && parsed >= minimum && parsed <= maximum
    ? parsed
    : null;
}

function money(value) {
  const amount = number(value);
  return amount === null ? 'Not supplied by API' : moneyFormatter.format(amount);
}

function costMoney(value) {
  const amount = boundedNumber(value, 0, Number.MAX_VALUE);
  return amount === null ? 'Not supplied by API' : moneyFormatter.format(amount);
}

function TextList({ items, emptyMessage }) {
  const messages = Array.isArray(items)
    ? items.filter((item) => typeof item === 'string' && item.trim())
    : [];

  if (messages.length === 0) {
    return <p className="text-sm leading-6 text-slate-600">{emptyMessage}</p>;
  }

  return (
    <ul className="space-y-2 text-sm leading-6 text-slate-700">
      {messages.map((item, index) => (
        <li key={`${index}-${item}`} className="flex items-start gap-2">
          <span
            className="mt-2 size-1.5 shrink-0 rounded-full bg-current"
            aria-hidden="true"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function SectionCard({ eyebrow, title, icon: Icon, children, className = '' }) {
  return (
    <section
      className={`print-report-section surface-card rounded-3xl p-5 sm:p-7 ${className}`}
      aria-label={title}
    >
      <div className="print-section-heading mb-5 flex items-start gap-3">
        {Icon && (
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
            <Icon size={20} aria-hidden="true" />
          </span>
        )}
        <div>
          {eyebrow && <p className="section-eyebrow">{eyebrow}</p>}
          <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-slate-950">
            {title}
          </h2>
        </div>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, note }) {
  return (
    <div className="print-metric rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-base font-semibold text-slate-950">
        {value}
      </dd>
      {note && <p className="mt-1 text-xs leading-5 text-slate-500">{note}</p>}
    </div>
  );
}

function MissingResults({ onHome, onBackToAssessment, missingState }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <div
        className="surface-card rounded-3xl p-6 sm:p-9"
        role="alert"
      >
        <span className="grid size-12 place-items-center rounded-2xl bg-amber-50 text-amber-800">
          <AlertCircle size={23} aria-hidden="true" />
        </span>
        <p className="section-eyebrow mt-6">Results unavailable</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
          {missingState
            ? 'This assessment is no longer in memory'
            : 'The API response did not contain usable assessment data'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {missingState
            ? 'RepairIQ keeps assessment results in the current page session only. A refresh or a direct visit to this URL does not restore an earlier result, so no assessment data is shown here.'
            : 'No result has been fabricated from the incomplete response. You can return to the assessment and try again, or go to the homepage.'}
        </p>
        {onBackToAssessment && (
          <button
            type="button"
            onClick={onBackToAssessment}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to assessment
          </button>
        )}
        <button
          type="button"
          onClick={onHome}
          className={`${onBackToAssessment ? 'ml-0 sm:ml-3' : ''} mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800`}
        >
          Return to homepage
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}

function SafetyAlert({ faultAssessment, decision, reportedConcern }) {
  const safetyMessages = [
    text(faultAssessment?.safety_message),
    ...(Array.isArray(decision?.warnings)
      ? decision.warnings.filter(
          (warning) =>
            typeof warning === 'string' &&
            /safety|stop using|exposed wiring/i.test(warning),
        )
      : []),
  ].filter((message, index, messages) => messages.indexOf(message) === index);

  return (
    <section
      className="print-safety-alert rounded-2xl border-2 border-red-300 bg-red-50 p-5 shadow-sm sm:p-7"
      role="alert"
      aria-labelledby="safety-alert-heading"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-red-100 text-red-800">
          <ShieldAlert size={23} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-800">
            Safety alert
          </p>
          <h2
            id="safety-alert-heading"
            className="mt-1 text-xl font-semibold text-red-950"
          >
            Safety takes priority over cost comparisons
          </h2>
          {reportedConcern && (
            <p className="mt-2 text-sm leading-6 text-red-950">
              You reported an immediate safety concern.
            </p>
          )}
          {safetyMessages.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm font-medium leading-6 text-red-950">
              {safetyMessages.map((message, index) => (
                <li key={`${index}-${message}`}>{message}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-6 text-red-950">
              {reportedConcern
                ? 'Your safety concern was reported, but the API did not return specific safety instructions. Contact a qualified technician before using or inspecting the appliance.'
                : 'The API indicated a safety concern but did not return specific safety instructions. Contact a qualified technician before using or inspecting the appliance.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function FaultAssessment({ faultAssessment }) {
  const matches = Array.isArray(faultAssessment?.results)
    ? faultAssessment.results.filter(isRecord).slice(0, 3)
    : [];

  return (
    <SectionCard
      eyebrow="02 · Fault assessment"
      title="Possible faults"
      icon={Wrench}
    >
      <p className="mb-4 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">
        Match scores describe text/structured similarity only. They are not
        validated probabilities that a fault is correct.
      </p>
      {matches.length > 0 ? (
        <div className="space-y-3">
          {matches.map((fault, index) => {
            const suppliedSeverity = text(fault.severity);
            const severity = ['low', 'medium', 'high', 'critical'].includes(
              suppliedSeverity,
            )
              ? suppliedSeverity
              : null;
            const severityClass =
              severity === null
                ? 'bg-slate-100 text-slate-700'
                : severity === 'critical' || severity === 'high'
                  ? 'bg-red-100 text-red-800'
                  : severity === 'medium'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-emerald-100 text-emerald-800';
            const matchScore = boundedNumber(fault.combined_score, 0, 1);
            const similarityScore = boundedNumber(fault.similarity_score, 0, 1);

            return (
              <article
                key={text(fault.fault_id) || `${index}-${text(fault.fault_name)}`}
                className="print-fault-item rounded-xl border border-slate-200 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-950">
                      {text(fault.fault_name) || 'Fault name not supplied by API'}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {text(fault.description) ||
                        'Fault description not supplied by API.'}
                    </p>
                  </div>
                  <span
                    className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1 text-xs font-bold capitalize ${severityClass}`}
                  >
                    {severity || 'Severity not supplied'}
                  </span>
                </div>
                <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Metric
                    label="Combined match score"
                    value={
                      matchScore === null
                        ? 'Not supplied by API'
                        : `${matchScore.toFixed(3)} / 1`
                    }
                  />
                  <Metric
                    label="Text similarity"
                    value={
                      similarityScore === null
                        ? 'Not supplied by API'
                        : `${similarityScore.toFixed(3)} / 1`
                    }
                  />
                  <Metric
                    label="Professional repair"
                    value={
                      typeof fault.requires_professional === 'boolean'
                        ? fault.requires_professional
                          ? 'Required'
                          : 'Not flagged'
                        : 'Not supplied by API'
                    }
                  />
                </dl>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="font-medium text-slate-800">
            {faultAssessment
              ? 'No possible faults were returned.'
              : 'Fault assessment was not included in the API response.'}
          </p>
          {text(faultAssessment?.message) && (
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {faultAssessment.message}
            </p>
          )}
        </div>
      )}
    </SectionCard>
  );
}

function CostEstimation({ costEstimation }) {
  const repairCost = isRecord(costEstimation?.repair_cost)
    ? costEstimation.repair_cost
    : null;
  const replacementCost = isRecord(costEstimation?.replacement_cost)
    ? costEstimation.replacement_cost
    : null;
  const savings = isRecord(costEstimation?.potential_savings)
    ? costEstimation.potential_savings
    : null;
  const isINR = costEstimation?.currency === 'INR';
  const formatCost = (value) =>
    isINR ? costMoney(value) : 'Currency not supplied as INR by API';

  return (
    <SectionCard
      eyebrow="04 · Cost estimation"
      title="Illustrative costs"
      icon={BadgeIndianRupee}
    >
      <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
        These are illustrative estimates, not verified market prices. Have all
        costs checked by a qualified technician before deciding or arranging a
        repair.
      </p>
      {costEstimation ? (
        <>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Metric label="Minimum repair cost" value={formatCost(repairCost?.minimum)} />
            <Metric label="Maximum repair cost" value={formatCost(repairCost?.maximum)} />
            <Metric label="Average repair cost" value={formatCost(repairCost?.average)} />
            <Metric
              label="Minimum replacement cost"
              value={formatCost(replacementCost?.minimum)}
            />
            <Metric
              label="Maximum replacement cost"
              value={formatCost(replacementCost?.maximum)}
            />
            <Metric
              label="Potential savings range"
              value={
                savings
                  ? `${formatCost(savings.minimum)} – ${formatCost(savings.maximum)}`
                  : 'Not supplied by API'
              }
            />
          </dl>
          {text(costEstimation.data_note) && (
            <p className="mt-4 text-xs leading-5 text-slate-500">
              {costEstimation.data_note}
            </p>
          )}
          {text(costEstimation.savings_note) && (
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {costEstimation.savings_note}
            </p>
          )}
        </>
      ) : (
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
          No cost estimate was included in the API response.
        </p>
      )}
    </SectionCard>
  );
}

function Repairability({ assessment }) {
  if (!isRecord(assessment)) {
    return (
      <SectionCard
        eyebrow="05 · Repairability"
        title="Repairability assessment"
        icon={CheckCircle2}
      >
        <p className="text-sm leading-6 text-slate-600">
          Insufficient verified data. A reliable repairability score cannot
          currently be calculated.
        </p>
      </SectionCard>
    );
  }

  const unknownStatus = assessment.status === 'insufficient_data';
  const score = number(assessment.repairability_score);
  const rating = text(assessment.repairability_rating);
  const criterionRows = REPAIRABILITY_CRITERIA.map((criterion) => ({
    ...criterion,
    score: boundedNumber(assessment.criteria_scores?.[criterion.key], 0, 10),
    weight: boundedNumber(assessment.criteria_weights?.[criterion.key], 0, 1),
  }));
  const complete =
    assessment.status === 'success' &&
    boundedNumber(assessment.repairability_score, 0, 10) !== null &&
    rating !== null &&
    criterionRows.every((criterion) => criterion.score !== null && criterion.weight !== null);
  const missingCriteria = Array.isArray(assessment.missing_criteria)
    ? assessment.missing_criteria.filter((key) => typeof key === 'string')
    : null;

  return (
    <SectionCard
      eyebrow="05 · Repairability"
      title="Repairability assessment"
      icon={CheckCircle2}
    >
      {unknownStatus ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="font-semibold text-amber-950">
            Insufficient verified data
          </h3>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            RepairIQ does not yet have verified repairability information for
            this appliance, so a reliable weighted score cannot be calculated.
            Unknown criteria are not estimated or treated as zero.
          </p>
          <p className="mt-2 text-sm font-medium text-amber-950">
            Criteria without verified data:{' '}
            {missingCriteria?.length
              ? missingCriteria
                  .map(
                    (key) =>
                      REPAIRABILITY_CRITERIA.find(
                        (criterion) => criterion.key === key,
                      )?.label || key,
                  )
                  .join(', ')
              : 'The API did not specify which criteria are missing.'}
          </p>
          {text(assessment.message) && (
            <p className="mt-2 text-xs leading-5 text-amber-900">
              {assessment.message}
            </p>
          )}
        </div>
      ) : complete ? (
        <>
          <div className="print-repairability-summary rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-950">
              Score: {score.toFixed(2)} / 10
            </p>
            <p className="mt-1 text-sm text-emerald-900">{rating}</p>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {criterionRows.map((criterion) => (
              <Metric
                key={criterion.key}
                label={criterion.label}
                value={`${criterion.score} / 10`}
                note={`Weight: ${criterion.weight.toFixed(2)}`}
              />
            ))}
          </dl>
        </>
      ) : (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Repairability details are incomplete in the API response. No score
          or rating is displayed.
        </p>
      )}
      {text(assessment.scoring_note) && (
        <p className="mt-4 text-xs leading-5 text-slate-500">
          {assessment.scoring_note}
        </p>
      )}
    </SectionCard>
  );
}

function Recommendation({ decision, hasINRCosts }) {
  const status = text(decision?.status);
  const type = text(decision?.decision);
  const title = text(decision?.decision_title);
  const costRatio = number(decision?.repair_cost_ratio);
  const remainingLife = number(decision?.remaining_life_years);
  const safetyOverride = status === 'safety_override';
  const tone = safetyOverride
    ? 'border-red-300 bg-red-50 text-red-950'
    : type === 'repair'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
      : type === 'replace'
        ? 'border-amber-200 bg-amber-50 text-amber-950'
        : 'border-slate-200 bg-slate-50 text-slate-950';
  const label = safetyOverride
    ? 'Professional assessment required'
    : decisionLabels[type] || title || 'Decision not supplied by API';
  const savings = isRecord(decision?.potential_savings)
    ? decision.potential_savings
    : null;

  return (
    <SectionCard
      eyebrow="03 · Backend recommendation"
      title="Repair or replace?"
      icon={CheckCircle2}
    >
      <div className={`print-recommendation-summary rounded-xl border p-4 sm:p-5 ${tone}`}>
        <p className="text-xs font-bold uppercase tracking-[0.13em]">
          {label}
        </p>
        {title && (
          <h3 className="mt-1 text-xl font-semibold">{title}</h3>
        )}
        {!decision && (
          <p className="mt-1 text-sm">
            The API response did not include a decision.
          </p>
        )}
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <Metric
            label="Repair cost ratio"
            value={
              costRatio === null || costRatio < 0
                ? 'Not supplied by API'
                : `${costRatio.toFixed(2)}%`
            }
          />
          <Metric
            label="Potential savings"
            value={
              savings && hasINRCosts
                ? `${money(savings.minimum)} – ${money(savings.maximum)}`
                : 'Not supplied by API'
            }
          />
          <Metric
            label="Remaining expected lifespan"
            value={
              remainingLife === null || remainingLife < 0
                ? 'Not supplied by API'
                : `${remainingLife} years`
            }
          />
        </dl>
      </div>

      <div className="mt-5">
        <h3 className="mb-2 font-semibold text-slate-900">
          Decision explanation
        </h3>
        <TextList
          items={decision?.reasoning}
          emptyMessage="The API did not provide a decision explanation."
        />
      </div>

      <div className="mt-5">
        <h3 className="mb-2 font-semibold text-slate-900">
          Decision warnings
        </h3>
        <TextList
          items={decision?.warnings}
          emptyMessage="No decision warnings were supplied by the API."
        />
      </div>

      {text(decision?.decision_note) && (
        <div className="mt-5 rounded-xl border border-slate-200 p-4">
          <h3 className="font-semibold text-slate-900">
            Assumptions and limitations
          </h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {decision.decision_note}
          </p>
        </div>
      )}
    </SectionCard>
  );
}

function ResultsDashboard({
  result,
  appliance,
  onBackToAssessment,
  onHome,
}) {
  const assessment = isRecord(result?.assessment) ? result.assessment : null;

  if (!assessment) {
    return (
      <div className="min-h-screen bg-slate-100">
        <MissingResults
          onHome={onHome}
          onBackToAssessment={isRecord(result) ? onBackToAssessment : null}
          missingState={!isRecord(result)}
        />
      </div>
    );
  }

  const submission = isRecord(result.submission) ? result.submission : {};
  const faultAssessment = isRecord(assessment.fault_assessment)
    ? assessment.fault_assessment
    : null;
  const decision = isRecord(assessment.decision) ? assessment.decision : null;
  const costEstimation = isRecord(assessment.cost_estimation)
    ? assessment.cost_estimation
    : null;
  const repairability = assessment.repairability_assessment;
  const status = text(assessment.status);
  const applianceName = text(appliance?.name);
  const applianceId = text(assessment.appliance_id);
  const symptom =
    text(faultAssessment?.user_symptom) || text(submission.symptoms);
  const applianceAge = boundedNumber(
    submission.applianceAgeYears,
    0,
    Number.MAX_VALUE,
  );
  const expectedLifespan = boundedNumber(
    assessment.expected_lifespan_years ?? submission.expectedLifespanYears,
    0,
    100,
  );
  const applianceCondition =
    conditionLabels[submission.applianceCondition] || 'Not supplied';
  const reportDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
  }).format(new Date());
  const safetyTriggered =
    faultAssessment?.safety_alert === true ||
    decision?.status === 'safety_override' ||
    submission.safetyConcern === true;
  const disclaimers = Array.isArray(assessment.disclaimers)
    ? assessment.disclaimers.filter(
        (disclaimer) => typeof disclaimer === 'string' && disclaimer.trim(),
      )
    : [];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="results-navigation site-header">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8 lg:px-10">
          <a
            href="/"
            onClick={(event) => {
              event.preventDefault();
              onHome();
            }}
            className="flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
            aria-label="RepairIQ homepage"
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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              <Printer size={16} aria-hidden="true" />
              Print report
            </button>
            <button
              type="button"
              onClick={onBackToAssessment}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Back to assessment</span>
              <span className="sm:hidden">Assessment</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              Homepage
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="print-report-header print-only-report">
        <p className="text-xl font-bold tracking-tight">RepairIQ</p>
        <p>Repair smarter. Replace less.</p>
        <h1>Appliance Repair Assessment Report</h1>
        <p>Report generated: {reportDate}</p>
      </div>

      <main className="print-report-main mx-auto max-w-7xl space-y-5 px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
        <section
          className="print-report-section print-report-summary surface-card rounded-3xl p-5 sm:p-7"
          aria-label="Assessment summary"
        >
          <p className="section-eyebrow">01 · Assessment summary</p>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                Assessment results
              </h1>
              <p className="mt-2 text-base font-medium text-slate-700">
                {applianceName || 'Appliance name not available'}
                {applianceId ? ` · ${applianceId}` : ''}
                {text(submission.brand) ? ` · ${submission.brand}` : ''}
              </p>
            </div>
            <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold capitalize text-slate-700">
              Status: {status ? status.replaceAll('_', ' ') : 'Not supplied by API'}
            </span>
          </div>
          {text(assessment.message) && (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              {assessment.message}
            </p>
          )}
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <Metric
              label="Appliance age"
              value={
                applianceAge === null
                  ? 'Not retained with this response'
                  : `${applianceAge} ${applianceAge === 1 ? 'year' : 'years'}`
              }
            />
            <Metric
              label="Expected useful life"
              value={
                expectedLifespan === null
                  ? 'Not retained with this response'
                  : `${expectedLifespan} ${expectedLifespan === 1 ? 'year' : 'years'}`
              }
            />
            <Metric
              label="Reported symptoms"
              value={symptom || 'Not supplied by API or form state'}
            />
          </dl>
          <dl className="print-appliance-details print-only-report mt-3 grid gap-3 sm:grid-cols-2">
            {text(submission.brand) && (
              <Metric label="Brand" value={text(submission.brand)} />
            )}
            <Metric label="Appliance condition" value={applianceCondition} />
          </dl>
          {!decision && (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
              The API response did not include a decision. No recommendation
              has been inferred.
            </p>
          )}
        </section>

        {safetyTriggered && (
          <SafetyAlert
            faultAssessment={faultAssessment}
            decision={decision}
            reportedConcern={submission.safetyConcern === true}
          />
        )}

        <div className="results-grid grid items-start gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)]">
          <div className="grid min-w-0 content-start gap-5">
            <FaultAssessment faultAssessment={faultAssessment} />
            <CostEstimation costEstimation={costEstimation} />
          </div>
          <div className="grid min-w-0 content-start gap-5">
            <Recommendation
              decision={decision}
              hasINRCosts={costEstimation?.currency === 'INR'}
            />
            <Repairability assessment={repairability} />
          </div>
        </div>

        <SectionCard
          eyebrow="06 · Disclosures"
          title="Important assumptions and limitations"
          icon={AlertCircle}
        >
          <TextList
            items={disclaimers}
            emptyMessage="No additional disclaimers were supplied by the API."
          />
        </SectionCard>
      </main>

      <footer className="print-report-footer border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs leading-5 text-slate-500 sm:px-8 lg:px-10">
          <p>
            Fault matches are not diagnoses. Cost ranges are illustrative and
            should be verified by a qualified technician.
          </p>
          <p className="print-only-report">
            RepairIQ provides decision support and illustrative estimates, not
            a certified technician diagnosis or quotation.
          </p>
          <p className="print-only-report">
            RepairIQ · Repair smarter. Replace less.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default ResultsDashboard;
