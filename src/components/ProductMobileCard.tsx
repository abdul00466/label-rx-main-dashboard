import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Product } from '@/types/product';
import { StatusBadge } from '@/components/StatusBadge';
import { ActionButtons } from '@/components/ActionButtons';

interface ProductMobileCardProps {
  product: Product;
  onViewReport: (productId: string) => void;
}

export const ProductMobileCard: React.FC<ProductMobileCardProps> = ({
  product,
  onViewReport
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'waiting-review':
        return 'waiting';
      case 'approved':
        return 'approved';
      case 'rejected':
        return 'rejected';
      default:
        return 'waiting';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'waiting-review':
        return 'Waiting Review';
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return status;
    }
  };

  return (
    <Card className="p-4">
      <CardContent className="p-0 space-y-3">
        <div className="flex items-start justify-between">
          <StatusBadge 
            status={getStatusLabel(product.status)}
            variant={getStatusVariant(product.status)}
          />
        </div>
        
        <div>
          <h3 className="font-medium text-foreground mb-1">
            {product.productName}
          </h3>
          <p className="text-sm text-muted-foreground">
            {product.industry} • {formatDate(product.uploadDate)}
          </p>
        </div>
        
        <ActionButtons 
          product={product}
          onViewReport={(p) => onViewReport(p.id)}
        />
      </CardContent>
    </Card>
  );
};