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
  const ApplianceIcon = iconsByName[appliance.name.toLowerCase()] ?? Wrench;
  const replacementRange = appliance.estimated_replacement_cost;

  return (
    <button
      type="button"
      onClick={() => onSelect(appliance.id)}
      aria-pressed={isSelected}
      className={`group flex h-full w-full flex-col rounded-3xl border bg-white p-5 text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 sm:p-6 ${
        isSelected
          ? 'border-emerald-800 ring-2 ring-emerald-800/15 shadow-[0_14px_35px_rgba(72,33,45,0.12)]'
          : 'border-slate-200 shadow-[0_7px_22px_rgba(53,42,43,0.035)] hover:-translate-y-1 hover:border-emerald-300 hover:shadow-[0_18px_38px_rgba(72,33,45,0.1)]'
      }`}
    >
      <span
        className={`grid size-14 place-items-center rounded-2xl transition ${
          isSelected
            ? 'bg-emerald-800 text-white'
            : 'bg-emerald-50 text-emerald-800 group-hover:bg-emerald-100'
        }`}
      >
        <ApplianceIcon size={23} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="mt-5 text-lg font-bold tracking-tight text-slate-950">
        {appliance.name}
      </span>
      <span className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-600">
        {appliance.description}
      </span>
      <span className="mt-5 grid gap-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
        <span className="flex items-center justify-between gap-2">
          Typical lifespan
          <span className="font-semibold text-slate-800">
            {appliance.typical_lifespan_years} years
          </span>
        </span>
        <span className="flex items-center justify-between gap-2">
          Replacement estimate
          <span className="text-right font-semibold text-slate-800">
            {inrFormatter.format(replacementRange.minimum)}–
            {inrFormatter.format(replacementRange.maximum)}
          </span>
        </span>
      </span>
      <span
        className={`mt-5 inline-flex items-center gap-2 text-sm font-bold ${
          isSelected
            ? 'text-emerald-800'
            : 'text-slate-500 group-hover:text-emerald-800'
        }`}
      >
        <span
          className={`grid size-5 place-items-center rounded-full border text-[10px] ${
            isSelected
              ? 'border-emerald-800 bg-emerald-800 text-white'
              : 'border-slate-300 text-transparent group-hover:border-emerald-600'
          }`}
          aria-hidden="true"
        >
          ✓
        </span>
        {isSelected ? 'Selected appliance' : 'Choose this appliance'}
      </span>
    </button>
  );
}

export default ApplianceCard;
