import React from "react";

export const Footer: React.FC = () => {
  const handleLinkClick = (linkType: string) => {
    alert(`${linkType} page would be implemented here`);
  };

  return (
    <footer className="flex w-full justify-between items-center mt-auto h-[62px] box-border bg-[#F7FBFF] px-20 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-md:flex-col max-md:gap-[15px] max-md:h-auto max-md:px-10 max-md:py-5 max-sm:gap-2.5 max-sm:px-5 max-sm:py-[15px]">
      <div className="text-[#3F3F3F] text-xs font-light leading-[22.2px] relative">
        Copyright © 2025 LabelRX
      </div>
      <nav className="flex items-center gap-10 relative max-md:gap-5 max-sm:flex-col max-sm:gap-2.5">
        <button
          onClick={() => handleLinkClick("Terms of Service")}
          className="text-[#3F3F3F] text-xs font-light leading-[22.2px] relative hover:text-[#0087FF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded px-1 py-0.5"
        >
          Terms of Service
        </button>
        <button
          onClick={() => handleLinkClick("Privacy Policy")}
          className="text-[#3F3F3F] text-xs font-light leading-[22.2px] relative hover:text-[#0087FF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded px-1 py-0.5"
        >
          Privacy Policy
        </button>
        <button
          onClick={() => handleLinkClick("Disclaimer")}
          className="text-[#3F3F3F] text-xs font-light leading-[22.2px] relative hover:text-[#0087FF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded px-1 py-0.5"
        >
          Disclaimer
        </button>
      </nav>
    </footer>
  );
};
