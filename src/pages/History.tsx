import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProductTable } from '@/components/ProductTable';
import { Product } from '@/types/product';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ProductReportModal } from '@/components/ProductReportModal';
import { ScrollArea } from '@/components/ui/scroll-area';

const History: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      loadUserProducts();
    }
  }, [user]);

  const loadUserProducts = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading products:', error);
        return;
      }

      // Transform the data to match the Product interface (align with Dashboard)
      const transformedProducts: Product[] = data.map(product => ({
        id: product.id,
        productName: product.product_name,
        industry: product.industry,
        uploadDate: new Date(product.created_at).toISOString().split('T')[0],
        status: product.status as 'waiting-review' | 'approved' | 'rejected' | 'payment-pending' | 'assigned',
        labelImageUrl: product.label_image_url,
        paymentStatus: product.payment_status as 'pending' | 'completed' | 'failed',
        stripeSessionId: product.stripe_session_id,
      }));

      setProducts(transformedProducts);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };
  const handleViewReport = (productId: string) => {
    setSelectedProductId(productId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedProductId(null);
  };

  if (loading) {
    return (
      <DashboardLayout activeMenuItem="history">
        <div className="w-full h-full flex flex-col p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-foreground">History</h1>
            <p className="text-muted-foreground mt-2">View your product submission history</p>
          </div>
          <div className="flex justify-center items-center py-8">
            <p className="text-muted-foreground">Loading your products...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout activeMenuItem="history">
      <ScrollArea className="w-full h-full">
        <div className="flex flex-col p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-foreground">History</h1>
            <p className="text-muted-foreground mt-2">View your product submission history</p>
          </div>
          
          <ProductTable
            products={products}
            onViewReport={handleViewReport}
          />

          <ProductReportModal
            productId={selectedProductId}
            isOpen={isModalOpen}
            onClose={handleCloseModal}
          />
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
};

export default History;