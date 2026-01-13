
import React, { useState } from 'react';
import { PlanOption, AddOnOption } from '@/types/subscription';
import { SubscriptionHeader } from './SubscriptionHeader';
import { PlanSelection } from './PlanSelection';
import { AddOnSelection } from './AddOnSelection';
import { SubscriptionFooter } from './SubscriptionFooter';
import { useTheme } from '@/contexts/ThemeContext';

interface SubscriptionPlanSelectorProps {
  onSubmit?: (data: SubscriptionData) => Promise<{ productId: string; product: Product } | void> | void;
  onBack?: () => void;
  formData?: FormData;
}

interface SubscriptionData {
  plan: PlanOption;
  addOns: AddOnOption[];
  formData?: FormData;
}

interface FormData {
  productName: string;
  industry: string;
  labelImage: File | null;
}

interface Product {
  id: string;
  productName: string;
  industry: string;
  status: string;
  labelImageUrl?: string;
}

export const SubscriptionPlanSelector: React.FC<SubscriptionPlanSelectorProps> = ({
  onSubmit,
  onBack,
  formData
}) => {
  const { isDarkMode } = useTheme();
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [selectedAddOns, setSelectedAddOns] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const planOptions: PlanOption[] = [
    { 
      id: 'core', 
      title: 'Core Filing', 
      price: '$149',
      features: [
        { text: 'Filing completed in 3–5 business days' },
        { text: 'FDA product registration' },
        { text: 'Guided, self-serve process' },
        { text: 'Email support included' }
      ]
    },
    { 
      id: 'renewal', 
      title: 'Renewal Filing', 
      price: '$99',
      features: [
        { text: 'Filing completed in 3–5 business days' }
      ]
    },
  ];

  const addOnOptions: AddOnOption[] = [
    { 
      id: 'expedited', 
      title: 'Expedited Filing', 
      price: '+$49',
      description: 'Get your filing processed in 48-72 hours from submission.'
    },
    { 
      id: 'translation', 
      title: 'Label Translation Support', 
      price: '+$25',
      description: 'Multi-language label formatting & compliance'
    },
  ];

  const handlePlanSelect = (planId: string) => {
    setSelectedPlan(planId);
  };

  const handleAddOnToggle = (addOnId: string) => {
    setSelectedAddOns(prev => {
      const newSet = new Set(prev);
      if (newSet.has(addOnId)) {
        newSet.delete(addOnId);
      } else {
        newSet.add(addOnId);
      }
      return newSet;
    });
  };

  const handleContinue = async () => {
    const selectedPlanData = planOptions.find(plan => plan.id === selectedPlan);
    const selectedAddOnData = addOnOptions.filter(addOn => selectedAddOns.has(addOn.id));
    
    if (!selectedPlanData) {
      console.error('No plan selected');
      return;
    }

    try {
      setIsProcessing(true);
      
      // First, create the product by calling the parent's onSubmit
      const productData = await onSubmit?.({
        plan: selectedPlanData,
        addOns: selectedAddOnData,
        formData
      });
      
      // Import the supabase client and useToast here to handle the payment
      const { supabase } = await import('@/integrations/supabase/client');
      const { toast } = await import('@/hooks/use-toast');

      const createdProductId = (productData as { productId: string })?.productId;
      
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: {
          plan: selectedPlanData,
          addOns: selectedAddOnData,
          productId: createdProductId
        }
      });

      if (error) {
        toast({
          title: "Payment Error",
          description: "Failed to create checkout session. Please try again.",
          variant: "destructive",
        });
        return;
      }

      if (data?.url) {
        // Try to open in new tab, fallback to same tab if blocked
        const newTab = window.open(data.url, '_blank');
        
        if (!newTab || newTab.closed || typeof newTab.closed == 'undefined') {
          // Pop-up blocked, redirect in same tab
          toast({
            title: "Redirecting to Payment",
            description: "Pop-ups are blocked. Redirecting to payment page...",
            variant: "default",
          });
          
          // Wait a moment for user to see the message
          setTimeout(() => {
            window.location.href = data.url;
          }, 2000);
        } else {
          toast({
            title: "Payment Tab Opened",
            description: "Complete your payment in the new tab to continue.",
            variant: "default",
          });
        }
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (error) {
      // Handle error with toast notification
      const { toast } = await import('@/hooks/use-toast');
      toast({
        title: "Payment Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className={`fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 ${isDarkMode ? 'dark' : ''}`}>
      <div className="max-w-[624px] w-full bg-card text-card-foreground rounded-lg border border-border shadow-sm max-h-[90vh] flex flex-col relative">
        <SubscriptionHeader />
        
        <div className="flex-1 overflow-y-auto px-10 py-5">
          <PlanSelection 
            plans={planOptions}
            selectedPlan={selectedPlan}
            onPlanSelect={handlePlanSelect}
          />
          
          <AddOnSelection 
            addOns={addOnOptions}
            selectedAddOns={selectedAddOns}
            onAddOnToggle={handleAddOnToggle}
          />
        </div>

        <SubscriptionFooter 
          onBack={onBack}
          onContinue={handleContinue}
          isLoading={isProcessing}
        />
      </div>
    </div>
  );
};
