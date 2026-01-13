
import React from 'react';
import { StepIndicator } from '@/components/ui/step-indicator';

interface SubscriptionHeaderProps {
  onClose?: () => void;
}

export const SubscriptionHeader: React.FC<SubscriptionHeaderProps> = ({ onClose }) => {
  return (
    <>
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground text-xl font-bold z-10"
          aria-label="Close form"
        >
          ×
        </button>
      )}
      <header className="w-full p-10 pb-5 border-b border-border">
        <StepIndicator currentStep={2} totalSteps={2} />
        <div className="w-full text-foreground mt-5">
          <h1 className="text-[34px] font-medium tracking-[-1.36px]">
            Choose Plan
          </h1>
          <p className="text-sm font-light leading-[26px] mt-2.5">
            Choose the plan for your label
          </p>
        </div>
      </header>
    </>
  );
};
