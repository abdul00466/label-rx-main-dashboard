
import React from 'react';
import { AddOnCard } from '@/components/SubscriptionAddOnCard';
import { AddOnOption } from '@/types/subscription';

interface AddOnSelectionProps {
  addOns: AddOnOption[];
  selectedAddOns: Set<string>;
  onAddOnToggle: (addOnId: string) => void;
}

export const AddOnSelection: React.FC<AddOnSelectionProps> = ({
  addOns,
  selectedAddOns,
  onAddOnToggle,
}) => {
  return (
    <section className="flex flex-col items-start gap-2.5 self-stretch mt-10">
      <h2 className="self-stretch text-[#393939] text-xl font-medium leading-[30px] tracking-[-0.8px]">
        Add On
      </h2>
      <fieldset className="flex w-full flex-col items-start gap-[5px] border-0 p-0 m-0">
        <legend className="sr-only">Select add-on services</legend>
        {addOns.map((addOn) => (
          <AddOnCard
            key={addOn.id}
            id={addOn.id}
            title={addOn.title}
            price={addOn.price}
            description={addOn.description}
            isSelected={selectedAddOns.has(addOn.id)}
            onToggle={onAddOnToggle}
          />
        ))}
      </fieldset>
    </section>
  );
};
