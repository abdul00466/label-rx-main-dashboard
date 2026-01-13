import React from "react";
import { Trash2, Edit, CreditCard } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { InfoField } from "./InfoField";
import { ViewButton } from "./ViewButton";
import { ActionButtons } from "./ActionButtons";
import { Product } from "@/types/product";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ProductCardProps {
  product: Product;
  onViewLabel?: (product: Product) => void;
  onViewReport?: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
  className?: string;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onViewLabel,
  onViewReport,
  onEdit,
  onDelete,
  className = "",
}) => {
  const { toast } = useToast();

  const handleViewLabel = () => {
    if (onViewLabel) {
      onViewLabel(product);
    } else {
      onViewLabel?.(product);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(product);
    }
  };

  const handleViewReport = () => {
    if (onViewReport) {
      onViewReport(product);
    }
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit(product);
    }
  };

  const handlePayNow = async () => {
    try {
      // Create checkout session for this existing product
      const { data, error } = await supabase.functions.invoke(
        "create-checkout",
        {
          body: {
            plan: { id: "renewal", title: "Renewal Filing", price: "$99" },
            addOns: [],
            productId: product.id,
          },
        }
      );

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
        const newTab = window.open(data.url, "_blank");

        if (!newTab || newTab.closed || typeof newTab.closed == "undefined") {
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

  const getStatusVariant = () => {
    // First check payment status
    if (product.paymentStatus === "pending") {
      return "waiting";
    }

    // Then check review status for completed payments
    switch (product.status) {
      case "waiting-review":
      case "assigned":
        return "waiting";
      case "approved":
        return "approved";
      case "rejected":
        return "rejected";
      default:
        return "waiting";
    }
  };

  const getStatusText = () => {
    // First check payment status
    if (product.paymentStatus === "pending") {
      return "Payment Required";
    }

    // Then check review status for completed payments
    switch (product.status) {
      case "waiting-review":
      case "assigned":
        return "Waiting Review";
      case "approved":
        return "Approved";
      case "rejected":
        return "Rejected";
      default:
        return "Waiting Review";
    }
  };

  return (
    <article
      className={`flex flex-col items-start gap-4 border shadow-sm bg-card text-card-foreground p-6 rounded-lg border-border relative ${className}`}
      role="article"
      aria-labelledby="product-title"
    >
      <header className="flex justify-between items-start w-full">
        <StatusBadge status={getStatusText()} variant={getStatusVariant()} />
        <button
          onClick={handleDelete}
          className="text-muted-foreground hover:text-destructive transition-colors p-1"
          aria-label="Delete upload"
          title="Cancel upload"
        >
          <Trash2 size={18} />
        </button>
      </header>

      <h2
        id="product-title"
        className="text-foreground text-lg font-medium leading-[26px] tracking-[-0.6px]"
      >
        {product.productName}
      </h2>

      <dl className="flex items-center gap-4 self-stretch flex-wrap">
        <InfoField label="Industry" value={product.industry} />
        <InfoField label="Upload date" value={product.uploadDate} />
        <InfoField label="Review date" value={product.uploadDate} />
      </dl>

      <footer className="w-full">
        <div className="flex gap-3 items-center justify-end">
          <ActionButtons
            product={product}
            onViewLabel={onViewLabel}
            onViewReport={onViewReport as any}
            onEdit={onEdit}
            showPayButton={product.paymentStatus === "pending"}
          />
        </div>
      </footer>
    </article>
  );
};

export type { Product };
