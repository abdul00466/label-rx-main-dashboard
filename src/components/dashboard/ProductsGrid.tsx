
import React from 'react';
import { ProductCard } from '@/components/ProductCard';
import { Product } from '@/types/product';
import { useToast } from '@/hooks/use-toast';

interface ProductsGridProps {
  products: Product[];
  onViewLabel?: (product: Product) => void;
  onViewReport?: (product: Product) => void;
  onEdit?: (product: Product) => void;
  onUploadClick?: () => void;
  onDeleteProduct?: (product: Product) => void;
  onRefreshProducts?: () => void;
}

export const ProductsGrid: React.FC<ProductsGridProps> = ({
  products,
  onViewLabel,
  onViewReport,
  onEdit,
  onUploadClick,
  onDeleteProduct,
  onRefreshProducts
}) => {
  const { toast } = useToast();
  
  if (products.length === 0) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 py-6">
        <div className="text-center text-muted-foreground">
          No products found. Upload your first label to get started.
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6">
      {/* Welcome Header Section */}
        <div className="mb-8 bg-card rounded-lg border border-border shadow-sm p-8">
          <div className="flex justify-between items-center max-md:flex-col max-md:gap-6">
            <div className="flex-1">
              <h1 className="text-card-foreground text-[28px] font-medium tracking-[-1.12px] mb-3 max-md:text-[24px] max-md:text-center">
                Welcome to LabelRX
              </h1>
              <p className="text-muted-foreground text-sm font-light leading-[25.9px] max-w-[500px] max-md:text-center max-md:text-xs">
                Ready to check your labels for FDA compliance? Upload your product label to start your compliance check — your report will be ready within 48 hours
              </p>
            </div>
            <div className="flex gap-3 max-md:flex-col max-md:w-full max-md:max-w-[300px]">
              <button
                onClick={async () => {
                  toast({
                    title: "Refreshing...",
                    description: "Checking payment status for all products.",
                  });
                  await onRefreshProducts?.();
                }}
                className="text-secondary-foreground text-center text-base font-semibold bg-secondary hover:bg-secondary/80 transition-all duration-200 ease-in-out px-6 py-4 rounded-md shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-offset-2"
                type="button"
              >
                Refresh Status
              </button>
              <button
                onClick={onUploadClick}
                className="text-primary-foreground text-center text-sm font-medium capitalize bg-primary hover:bg-primary/90 transition-all duration-200 ease-in-out px-[25px] py-5 rounded-md shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 focus:ring-offset-2 max-md:w-full"
                type="button"
              >
                Upload A New Label
              </button>
            </div>
          </div>
        </div>

      {/* Products Section */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-foreground mb-1">Your Upload</h2>
        <p className="text-muted-foreground text-sm">Track the status of your label submissions</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {products.map((product) => (
           <ProductCard
             key={product.id}
             product={product}
             onViewLabel={onViewLabel}
             onViewReport={onViewReport}
             onEdit={onEdit}
             onDelete={onDeleteProduct}
           />
        ))}
      </div>
    </div>
  );
};
