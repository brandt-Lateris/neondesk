'use client';

import { cn } from '../lib/utils';

const WIZARD_STEPS = [
  { number: 1, label: 'Configure' },
  { number: 2, label: 'Guest Details' },
  { number: 3, label: 'Review & Confirm' },
];

export default function BookingWizard({ currentStep, children }) {
  return (
    <div className="space-y-6">
      {/* Progress stepper */}
      <div className="flex items-center justify-center">
        {WIZARD_STEPS.map((step, idx) => {
          const isActive = step.number === currentStep;
          const isCompleted = step.number < currentStep;
          const isFuture = step.number > currentStep;

          return (
            <div key={step.number} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center font-mono text-body-sm font-bold border-2 transition-all duration-300',
                    isActive && 'bg-neon-cyan border-neon-cyan text-bg-primary shadow-glow-cyan',
                    isCompleted && 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan',
                    isFuture && 'bg-bg-secondary border-border-default text-text-tertiary'
                  )}
                >
                  {isCompleted ? (
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                      <path d="M4 9l4 4 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    step.number
                  )}
                </div>
                <span
                  className={cn(
                    'mt-1.5 text-caption font-medium whitespace-nowrap',
                    isActive && 'text-neon-cyan',
                    isCompleted && 'text-neon-cyan/70',
                    isFuture && 'text-text-tertiary'
                  )}
                >
                  {step.label}
                </span>
              </div>

              {idx < WIZARD_STEPS.length - 1 && (
                <div
                  className={cn(
                    'w-16 sm:w-24 h-0.5 mx-3 rounded-full transition-all duration-300',
                    step.number < currentStep ? 'bg-neon-cyan' : 'bg-border-default'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step content */}
      <div className="animate-fade-in">{children}</div>
    </div>
  );
}
