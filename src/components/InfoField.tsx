import React from 'react';

interface InfoFieldProps {
  label: string;
  value: string;
  className?: string;
}

export const InfoField: React.FC<InfoFieldProps> = ({ 
  label, 
  value, 
  className = '' 
}) => {
  return (
    <div className={`flex flex-col items-start flex-[1_0_0] max-md:min-w-0 max-sm:flex-none ${className}`}>
      <dt className="text-muted-foreground text-xs font-light leading-[22.2px]">
        {label}
      </dt>
      <dd className="text-foreground text-sm font-light leading-[25.9px]">
        {value}
      </dd>
    </div>
  );
};
