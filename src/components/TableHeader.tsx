import React from 'react';
import { TableHead, TableHeader as ShadcnTableHeader, TableRow } from '@/components/ui/table';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { SortField, SortDirection } from '@/types/product';

interface TableHeaderProps {
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
}

export const TableHeader: React.FC<TableHeaderProps> = ({
  sortField,
  sortDirection,
  onSort
}) => {
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4" />;
    }
    return sortDirection === 'asc' ? 
      <ArrowUp className="w-4 h-4" /> : 
      <ArrowDown className="w-4 h-4" />;
  };

  const handleSort = (field: SortField) => {
    onSort(field);
  };

  return (
    <ShadcnTableHeader>
      <TableRow>
        <TableHead 
          className="cursor-pointer hover:bg-muted/50 transition-colors"
          onClick={() => handleSort('productName')}
        >
          <div className="flex items-center gap-2">
            Product Name
            {getSortIcon('productName')}
          </div>
        </TableHead>
        <TableHead 
          className="cursor-pointer hover:bg-muted/50 transition-colors"
          onClick={() => handleSort('industry')}
        >
          <div className="flex items-center gap-2">
            Industry
            {getSortIcon('industry')}
          </div>
        </TableHead>
        <TableHead 
          className="cursor-pointer hover:bg-muted/50 transition-colors"
          onClick={() => handleSort('uploadDate')}
        >
          <div className="flex items-center gap-2">
            Upload Date
            {getSortIcon('uploadDate')}
          </div>
        </TableHead>
        <TableHead 
          className="cursor-pointer hover:bg-muted/50 transition-colors"
          onClick={() => handleSort('status')}
        >
          <div className="flex items-center gap-2">
            Status
            {getSortIcon('status')}
          </div>
        </TableHead>
        <TableHead>Actions</TableHead>
      </TableRow>
    </ShadcnTableHeader>
  );
};