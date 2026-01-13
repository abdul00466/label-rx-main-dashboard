import React from 'react';
import { TableCell, TableRow as ShadcnTableRow } from '@/components/ui/table';
import { Product } from '@/types/product';
import { StatusBadge } from '@/components/StatusBadge';
import { ActionButtons } from '@/components/ActionButtons';

interface TableRowProps {
  product: Product;
  onViewReport: (productId: string) => void;
}

export const TableRow: React.FC<TableRowProps> = ({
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

  const getStatusVariant = (status: string, paymentStatus?: string) => {
    // First check payment status
    if (paymentStatus === 'pending') {
      return 'waiting';
    }
    
    // Then check review status for completed payments
    switch (status) {
      case 'waiting-review':
      case 'assigned':
      case 'payment-pending':
        return 'waiting';
      case 'approved':
        return 'approved';
      case 'rejected':
        return 'rejected';
      default:
        return 'waiting';
    }
  };

  const getStatusLabel = (status: string, paymentStatus?: string) => {
    // First check payment status
    if (paymentStatus === 'pending') {
      return 'Payment Required';
    }
    
    // Then check review status for completed payments
    switch (status) {
      case 'waiting-review':
      case 'assigned':
      case 'payment-pending':
        return 'Waiting Review';
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Waiting Review';
    }
  };
  return (
    <ShadcnTableRow>
      <TableCell className="font-medium">
        {product.productName}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {product.industry}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {formatDate(product.uploadDate)}
      </TableCell>
      <TableCell>
        <StatusBadge 
          status={getStatusLabel(product.status, product.paymentStatus)}
          variant={getStatusVariant(product.status, product.paymentStatus)}
        />
      </TableCell>
      <TableCell>
        <ActionButtons 
          product={product}
          onViewReport={(p) => onViewReport(p.id)}
          showPayButton={product.paymentStatus === 'pending'}
        />
      </TableCell>
    </ShadcnTableRow>
  );
};