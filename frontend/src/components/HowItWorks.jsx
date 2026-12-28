import {
  BadgeIndianRupee,
  ClipboardList,
  MessageSquareText,
} from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Select your appliance',
    description:
      'Choose the appliance you want to understand. Details come from the RepairIQ service.',
    Icon: ClipboardList,
  },
  {
    number: '02',
    title: 'Describe the problem',
    description:
      'Tell us what you have noticed, including sounds, changes, or safety concerns.',
    Icon: MessageSquareText,
  },
  {
    number: '03',
    title: 'Review your options',
    description:
      'Explore possible faults, illustrative costs, repairability, and the backend recommendation.',
    Icon: BadgeIndianRupee,
  },
];

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-y border-slate-200 bg-white/60"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="section-eyebrow">A thoughtful process</p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl"
          >
            A clearer next step, in three parts
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Share what you know, then review the available evidence with
            assumptions and uncertainty kept visible.
          </p>
        </div>
        <ol className="relative mt-11 grid gap-4 md:grid-cols-3">
          {steps.map(({ number, title, description, Icon }, index) => (
            <li
              key={number}
              className="surface-card relative p-6 sm:p-7"
            >
              {index < steps.length - 1 && (
                <span
                  className="absolute left-[5.25rem] right-[-1.5rem] top-[2.4rem] hidden h-px bg-slate-200 lg:block"
                  aria-hidden="true"
                />
              )}
              <div className="relative flex items-center justify-between">
                <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
                  <Icon size={22} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="font-mono text-xs font-bold tracking-widest text-emerald-800">
                  {number}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-bold leading-6 text-slate-950">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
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
