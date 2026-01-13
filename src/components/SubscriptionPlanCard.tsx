import React from "react";
interface PlanFeature {
  text: string;
  isBold?: boolean;
}
interface PlanCardProps {
  id: string;
  title: string;
  price: string;
  features: PlanFeature[];
  isSelected: boolean;
  onSelect: (id: string) => void;
}
export const PlanCard: React.FC<PlanCardProps> = ({
  id,
  title,
  price,
  features,
  isSelected,
  onSelect,
}) => {
  const handleClick = () => {
    onSelect(id);
  };
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(id);
    }
  };
  return (
    <div
      className="flex flex-col justify-center items-start gap-2.5 self-stretch rounded border border-border bg-card p-5 border-solid max-sm:p-[15px] cursor-pointer"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="radio"
      aria-checked={isSelected}
      aria-labelledby={`plan-${id}-title`}
    >
      <div className="flex items-start gap-5 self-stretch">
        <div>
          <div
            dangerouslySetInnerHTML={{
              __html: isSelected
                ? `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 20px; height: 20px"> <circle cx="10" cy="10" r="9" stroke="#0087FF" stroke-width="2"></circle> <circle cx="10" cy="10" r="6" fill="#0087FF"></circle> </svg>`
                : `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style="width: 20px; height: 20px"> <circle cx="10" cy="10" r="9" stroke="#D7D7D7" stroke-width="2"></circle> </svg>`,
            }}
          />
        </div>
        <div className="flex flex-col justify-center items-start gap-2.5 flex-[1_0_0]">
          <div className="flex justify-between items-center self-stretch">
            <div
              id={`plan-${id}-title`}
              className="text-foreground text-base font-medium max-sm:text-[15px]"
            >
              {title}
            </div>
            <div className="text-foreground text-base font-medium max-sm:text-[15px]">
              {price}
            </div>
          </div>
          <div className="flex flex-col items-start gap-10 self-stretch bg-muted p-2.5 rounded-md">
            <div className="flex flex-col items-start flex-[1_0_0] self-stretch">
              <div className="self-stretch text-muted-foreground text-[10px] font-light leading-[18.5px]">
                One Time Payment
              </div>
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="self-stretch text-muted-foreground text-[10px] font-light leading-[18.5px]"
                >
                  {feature.isBold ? (
                    <span className="font-bold">{feature.text}</span>
                  ) : (
                    feature.text
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
