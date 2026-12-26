import {
  BadgeIndianRupee,
  ClipboardList,
  MessageSquareText,
  Scale,
} from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Select your appliance',
    description: 'Choose the household appliance that needs attention.',
    Icon: ClipboardList,
  },
  {
    number: '02',
    title: 'Describe its symptoms',
    description: 'Share what you have noticed to help narrow down possible faults.',
    Icon: MessageSquareText,
  },
  {
    number: '03',
    title: 'Review fault and repair-cost estimates',
    description: 'Explore possible causes and illustrative repair-cost ranges.',
    Icon: BadgeIndianRupee,
  },
  {
    number: '04',
    title: 'Make an informed repair-or-replace decision',
    description:
      'Compare the available evidence before choosing whether to repair or replace.',
    Icon: Scale,
  },
];

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-y border-slate-200 bg-slate-100/70"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
        <div className="max-w-2xl">
          <p className="section-eyebrow">A simple, transparent process</p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
          >
            How it works
          </h2>
        </div>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ number, title, description, Icon }) => (
            <li
              key={number}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
                  <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-semibold tracking-wider text-emerald-800">
                  {number}
                </span>
              </div>
              <h3 className="mt-6 text-base font-semibold leading-6 text-slate-900">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default HowItWorks;
