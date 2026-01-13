import React from 'react';

interface FormFieldProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({ label, children, className = "" }) => {
  return (
    <fieldset className={`min-h-[77px] w-full ${className} max-md:max-w-full`}>
      <legend className="text-foreground text-xs font-medium leading-[22px] capitalize max-md:max-w-full">
        {label}
      </legend>
      <div className="w-full text-sm text-muted-foreground font-light leading-[26px] mt-[5px] max-md:max-w-full">
        {children}
      </div>
    </fieldset>
  );
};
