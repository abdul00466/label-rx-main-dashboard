import React, { useState, useMemo } from "react";
import { Table, TableBody } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import {
  Product,
  SortField,
  SortDirection,
  SortState,
  PaginationState,
} from "@/types/product";
import { TableHeader } from "@/components/TableHeader";
import { TableRow } from "@/components/TableRow";
import { ProductMobileCard } from "@/components/ProductMobileCard";
import { Pagination } from "@/components/Pagination";

interface ProductTableProps {
  products: Product[];
  onViewReport: (productId: string) => void;
}

export const ProductTable: React.FC<ProductTableProps> = ({
  products,
  onViewReport,
}) => {
  const [sortState, setSortState] = useState<SortState>({
    field: "uploadDate",
    direction: "desc",
  });

  const [pagination, setPagination] = useState<PaginationState>({
    currentPage: 1,
    itemsPerPage: 10,
    totalItems: products.length,
  });

  const handleSort = (field: SortField) => {
    setSortState((prev) => ({
      field,
      direction:
        prev.field === field && prev.direction === "asc" ? "desc" : "asc",
    }));
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, currentPage: page }));
  };

  const handleItemsPerPageChange = (itemsPerPage: number) => {
    setPagination((prev) => ({
      ...prev,
      itemsPerPage,
      currentPage: 1, // Reset to first page when changing items per page
    }));
  };

  const sortedAndPaginatedProducts = useMemo(() => {
    let sorted = [...products];

    // Sort products
    sorted.sort((a, b) => {
      const { field, direction } = sortState;
      let aValue: string | number = a[field];
      let bValue: string | number = b[field];

      // Handle date sorting
      if (field === "uploadDate") {
        aValue = new Date(aValue as string).getTime();
        bValue = new Date(bValue as string).getTime();
      }

      if (aValue < bValue) return direction === "asc" ? -1 : 1;
      if (aValue > bValue) return direction === "asc" ? 1 : -1;
      return 0;
    });

    // Update total items for pagination
    const updatedPagination = { ...pagination, totalItems: sorted.length };
    if (JSON.stringify(updatedPagination) !== JSON.stringify(pagination)) {
      setPagination(updatedPagination);
    }

    // Paginate products
    const startIndex = (pagination.currentPage - 1) * pagination.itemsPerPage;
    const endIndex = startIndex + pagination.itemsPerPage;

    return sorted.slice(startIndex, endIndex);
  }, [products, sortState, pagination.currentPage, pagination.itemsPerPage]);

  if (products.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-foreground mb-2">
            No History Yet
          </h3>
          <p className="text-muted-foreground">
            Your product submission history will appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Desktop Table View */}
      <div className="hidden lg:block">
        <Card className="overflow-hidden">
          <Table>
            <TableHeader
              sortField={sortState.field}
              sortDirection={sortState.direction}
              onSort={handleSort}
            />
            <TableBody>
              {sortedAndPaginatedProducts.map((product) => (
                <TableRow
                  key={product.id}
                  product={product}
                  onViewReport={onViewReport}
                />
              ))}
            </TableBody>
          </Table>
        </Card>
      </div>

      {/* Tablet View - 2 Column Grid */}
      <div className="hidden md:grid md:grid-cols-2 md:gap-4 lg:hidden">
        {sortedAndPaginatedProducts.map((product) => (
          <ProductMobileCard
            key={product.id}
            product={product}
            onViewReport={onViewReport}
          />
        ))}
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {sortedAndPaginatedProducts.map((product) => (
          <ProductMobileCard
            key={product.id}
            product={product}
            onViewReport={onViewReport}
          />
        ))}
      </div>

      <Pagination
        pagination={pagination}
        onPageChange={handlePageChange}
        onItemsPerPageChange={handleItemsPerPageChange}
      />
    </div>
  );
};
