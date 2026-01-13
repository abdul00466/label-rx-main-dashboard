import React from 'react';
import { Button } from '@/components/ui/button';
import { Product } from '@/types/product';
import { CreditCard, Eye, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ActionButtonsProps {
  product: Product;
  onViewLabel?: (product: Product) => void;
  onViewReport?: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
  showPayButton?: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  product,
  onViewLabel,
  onViewReport,
  onEdit,
  onDelete,
  showPayButton = false
}) => {
  const { toast } = useToast();

  const handlePayNow = async () => {
    try {
      // Create checkout session for this existing product
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: {
          plan: { id: 'core', title: 'Core Filing', price: '$149', features: [{ text: 'One-time label compliance review' }] },
          addOns: [],
          productId: product.id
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
      }
    } catch (error) {
      toast({
        title: "Payment Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleViewReport = () => {
    if (onViewReport) {
      onViewReport(product);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {showPayButton && (
        <Button
          onClick={handlePayNow}
          className="flex items-center gap-2"
          size="sm"
        >
          <CreditCard className="w-4 h-4" />
          Pay Now
        </Button>
      )}
      
      {onViewLabel && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewLabel(product)}
          className="flex items-center gap-2"
        >
          <Eye className="w-4 h-4" />
          View Label
        </Button>
      )}
      
      {onViewReport && (product.status === 'approved' || product.status === 'rejected') && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleViewReport}
          className="flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          View Report
        </Button>
      )}
    </div>
  );
}