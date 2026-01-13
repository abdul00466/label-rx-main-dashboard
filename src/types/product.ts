
export interface Product {
  id: string;
  productName: string;
  industry: string;
  uploadDate: string;
  status: 'waiting-review' | 'approved' | 'rejected' | 'payment-pending' | 'assigned';
  labelImage?: File | null;
  labelImageUrl?: string | null;
  paymentStatus?: 'pending' | 'completed' | 'failed';
  stripeSessionId?: string | null;
}

export type SortField = 'productName' | 'industry' | 'uploadDate' | 'status';
export type SortDirection = 'asc' | 'desc';

export interface SortState {
  field: SortField;
  direction: SortDirection;
}

export interface PaginationState {
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
}
