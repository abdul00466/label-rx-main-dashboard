import React from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'waiting' | 'approved' | 'rejected';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ 
  status, 
  variant = 'waiting' 
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'waiting':
        return 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950';
      case 'approved':
        return 'text-green-700 bg-green-50 dark:text-green-300 dark:bg-green-950';
      case 'rejected':
        return 'text-red-700 bg-red-50 dark:text-red-300 dark:bg-red-950';
      default:
        return 'text-amber-700 bg-amber-50 dark:text-amber-300 dark:bg-amber-950';
    }
  };

  return (
    <span
      className={`text-[10px] font-medium leading-[18.5px] gap-2.5 px-2.5 py-0.5 rounded-[3px] inline-block ${getVariantStyles()}`}
      role="status"
      aria-label={`Status: ${status}`}
    >
      {status}
    </span>
  );
};
