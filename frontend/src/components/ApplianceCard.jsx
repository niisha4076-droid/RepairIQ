import {
  Droplets,
  Fan,
  Refrigerator,
  Tv,
  WashingMachine,
  Wrench,
} from 'lucide-react';

const iconsByName = {
  'ceiling fan': Fan,
  'washing machine': WashingMachine,
  refrigerator: Refrigerator,
  'water purifier': Droplets,
  television: Tv,
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function ApplianceCard({ appliance, isSelected, onSelect }) {
  const ApplianceIcon =
    iconsByName[appliance.name.toLowerCase()] ?? Wrench;
  const replacementRange = appliance.estimated_replacement_cost;

  return (
    <button
      type="button"
      onClick={() => onSelect(appliance.id)}
      aria-pressed={isSelected}
      className={`group flex h-full w-full flex-col rounded-2xl border bg-white p-5 text-left shadow-sm transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:p-6 ${
        isSelected
          ? 'border-emerald-700 ring-2 ring-emerald-700/15'
          : 'border-slate-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md'
      }`}
    >
      <span
        className={`grid size-12 place-items-center rounded-xl transition ${
          isSelected
            ? 'bg-emerald-800 text-white'
            : 'bg-emerald-50 text-emerald-800 group-hover:bg-emerald-100'
        }`}
      >
        <ApplianceIcon size={22} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="mt-5 text-base font-semibold tracking-tight text-slate-900">
        {appliance.name}
      </span>
      <span className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-500">
        {appliance.description}
      </span>
      <span className="mt-5 flex w-full flex-wrap justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span>Typical lifespan</span>
        <span className="font-semibold text-slate-700">
          {appliance.typical_lifespan_years} years
        </span>
      </span>
      <span className="mt-2 flex w-full flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
        <span>Replacement estimate</span>
        <span className="font-semibold text-slate-700">
          {inrFormatter.format(replacementRange.minimum)}–
          {inrFormatter.format(replacementRange.maximum)}
        </span>
      </span>
      <span
        className={`mt-5 inline-flex items-center gap-1.5 text-sm font-semibold ${
          isSelected
            ? 'text-emerald-800'
            : 'text-slate-500 group-hover:text-emerald-800'
        }`}
      >
        {isSelected ? 'Selected' : 'Select appliance'}
        {isSelected && <span aria-hidden="true">✓</span>}
      </span>
    </button>
  );
}

export default ApplianceCard;
