import { Check } from 'lucide-react';

const STEPS = [
  { num: 1, label: 'Trip Cart' },
  { num: 2, label: 'Passengers' },
  { num: 3, label: 'Customer Info' },
  { num: 4, label: 'Payment' },
  { num: 5, label: 'Confirmed' },
];

export function CheckoutStepper({ activeStep }: { activeStep: number }) {
  return (
    <div className="max-w-3xl mx-auto mb-8">
      <div className="flex items-center justify-between">
        {STEPS.map((s, idx) => {
          const done = s.num < activeStep;
          const active = s.num === activeStep;
          return (
            <div key={s.num} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : active
                      ? 'bg-[#0B1F3A] text-white ring-4 ring-[#0B1F3A]/15'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : s.num}
                </div>
                <span
                  className={`text-[11px] font-semibold hidden sm:block ${
                    active ? 'text-[#0B1F3A]' : done ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 rounded-full ${
                    done ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
