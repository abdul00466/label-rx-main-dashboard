
import React from 'react';
import { PlanCard } from '@/components/SubscriptionPlanCard';
import { PlanOption } from '@/types/subscription';

interface PlanSelectionProps {
  plans: PlanOption[];
  selectedPlan: string;
  onPlanSelect: (planId: string) => void;
}

export const PlanSelection: React.FC<PlanSelectionProps> = ({ 
  plans, 
  selectedPlan, 
  onPlanSelect 
}) => {
  return (
    <fieldset className="flex flex-col items-start gap-2.5 self-stretch border-0 p-0 m-0">
      <legend className="sr-only">Select a filing plan</legend>
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          id={plan.id}
          title={plan.title}
          price={plan.price}
          features={plan.features}
          isSelected={selectedPlan === plan.id}
          onSelect={onPlanSelect}
        />
      ))}
    </fieldset>
  );
};
