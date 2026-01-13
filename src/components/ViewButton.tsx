import React from "react";

interface ViewButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "tertiary";
  className?: string;
}

export const ViewButton: React.FC<ViewButtonProps> = ({
  children,
  onClick,
  variant = "primary",
  className = "",
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case "primary":
        return "border-primary text-primary hover:bg-primary hover:text-primary-foreground";
      case "secondary":
        return "border-muted-foreground text-muted-foreground hover:bg-muted-foreground hover:text-background";
      case "tertiary":
        return "border-border text-muted-foreground hover:bg-muted hover:text-foreground";
      default:
        return "border-primary text-primary hover:bg-primary hover:text-primary-foreground";
    }
  };

  return (
    <button
      className={`flex justify-center items-center gap-2 cursor-pointer px-4 py-2.5 rounded-[5px] border-[1.5px] border-solid transition-colors duration-200 max-sm:self-stretch max-sm:px-5 max-sm:py-3 ${getVariantStyles()} ${className}`}
      onClick={onClick}
      type="button"
    >
      <span className="flex items-center gap-2 text-center text-xs font-medium leading-[22.2px] capitalize max-sm:text-sm">
        {children}
      </span>
    </button>
  );
};
