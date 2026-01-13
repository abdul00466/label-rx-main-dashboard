import React from 'react';

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep, totalSteps }) => {
  return (
    <div
      className="text-primary self-stretch flex-1 shrink basis-[0%] rounded w-full gap-2.5 text-xs font-medium capitalize leading-[22px] bg-muted px-5 py-2.5 max-md:max-w-full"
      role="progressbar"
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
      aria-label={`Step ${currentStep} of ${totalSteps}`}
    >
      Step {currentStep}/{totalSteps}
    </div>
  );
};
