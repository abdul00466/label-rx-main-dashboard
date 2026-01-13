import React from "react";

interface AddOnCardProps {
  id: string;
  title: string;
  price: string;
  description: string;
  isSelected: boolean;
  onToggle: (id: string) => void;
}

export const AddOnCard: React.FC<AddOnCardProps> = ({
  id,
  title,
  price,
  description,
  isSelected,
  onToggle,
}) => {
  const handleClick = () => {
    onToggle(id);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggle(id);
    }
  };

  return (
    <div
      className="flex flex-col justify-center items-start gap-2.5 self-stretch rounded border border-border bg-card p-5 border-solid max-sm:p-[15px] cursor-pointer"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="checkbox"
      aria-checked={isSelected}
      aria-labelledby={`addon-${id}-title`}
    >
      <div className="flex items-start gap-5 self-stretch">
        <div className="flex justify-center items-center pl-0 pr-0.5 pt-0 pb-0.5">
          <div
            className="w-[18px] h-[18px] relative rounded-sm bg-background border border-border"
            style={{
              backgroundColor: isSelected
                ? "hsl(var(--primary))"
                : "hsl(var(--background))",
              borderColor: isSelected
                ? "hsl(var(--primary))"
                : "hsl(var(--border))",
            }}
          >
            {isSelected && (
              <div
                dangerouslySetInnerHTML={{
                  __html: `<svg class="checkmark" width="13" height="10" viewBox="0 0 13 10" fill="none" xmlns="http://www.w3.org/2000/svg" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); width: 10px; height: 7px"><path d="M1.25 4.43182L4.77941 8.25L11.25 1.25" stroke="white" stroke-width="2" stroke-linecap="round"></path></svg>`,
                }}
              />
            )}
          </div>
        </div>
        <div className="flex flex-col justify-center items-start gap-2.5 flex-[1_0_0]">
          <div className="flex justify-between items-center self-stretch">
            <div
              id={`addon-${id}-title`}
              className="text-foreground text-base font-medium max-sm:text-[15px]"
            >
              {title}
            </div>
            <div className="text-foreground text-base font-medium max-sm:text-[15px]">
              {price}
            </div>
          </div>
          <div className="self-stretch text-muted-foreground text-[10px] font-light leading-[18.5px]">
            {description}
          </div>
        </div>
      </div>
    </div>
  );
};
