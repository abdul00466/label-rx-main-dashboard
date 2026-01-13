
import React from 'react';

interface SubscriptionFooterProps {
  onBack?: () => void;
  onContinue: () => void;
  isLoading?: boolean;
}

export const SubscriptionFooter: React.FC<SubscriptionFooterProps> = ({ onBack, onContinue, isLoading = false }) => {
  return (
    <div className="p-10 pt-5 border-t border-border">
      <div className="flex flex-col justify-center items-center gap-[15px] self-stretch">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="gap-2.5 self-stretch text-primary text-center text-sm font-medium capitalize cursor-pointer bg-background border border-primary px-[25px] py-5 rounded-md max-sm:text-[13px] max-sm:px-5 max-sm:py-[18px] hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={onContinue}
          disabled={isLoading}
          className="gap-2.5 self-stretch text-primary-foreground text-center text-sm font-medium capitalize cursor-pointer bg-primary px-[25px] py-5 rounded-md max-sm:text-[13px] max-sm:px-5 max-sm:py-[18px] border-0 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Processing...' : 'Continue To Payment'}
        </button>
      </div>
    </div>
  );
};
