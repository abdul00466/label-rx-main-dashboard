
import React, { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { WelcomeSection } from '@/components/dashboard/WelcomeSection';
import { ProductsGrid } from '@/components/dashboard/ProductsGrid';
import { UploadForm } from '@/components/upload-form';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { ProductReportModal } from '@/components/ProductReportModal';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Product } from '@/types/product';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface ProductFormData {
  productName: string;
  industry: string;
  labelImage: File | null;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [viewingReport, setViewingReport] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Check for password recovery flow and payment status when component mounts
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    // Check for payment status and verify if needed
    const paymentStatus = urlParams.get('payment');
    const sessionId = urlParams.get('session_id');
    const productId = urlParams.get('product_id');

    if (paymentStatus === 'success' && sessionId && productId) {
      // Verify payment status with backend
      verifyPayment(sessionId, productId);
      // Clean up URL parameters
      urlParams.delete('payment');
      urlParams.delete('session_id');
      urlParams.delete('product_id');
      const newUrl = urlParams.toString() ? `${window.location.pathname}?${urlParams.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    } else if (paymentStatus === 'success') {
      toast({
        title: "Payment Successful!",
        description: "Your payment has been processed successfully. Your product will now be reviewed.",
        variant: "default",
      });
      // Clean up URL parameters
      urlParams.delete('payment');
      const newUrl = urlParams.toString() ? `${window.location.pathname}?${urlParams.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    } else if (paymentStatus === 'cancelled') {
      toast({
        title: "Payment Cancelled",
        description: "Your payment was cancelled. You can try again anytime.",
        variant: "destructive",
      });
      // Clean up URL parameters
      urlParams.delete('payment');
      const newUrl = urlParams.toString() ? `${window.location.pathname}?${urlParams.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
    
    const isRecovery = urlParams.get('type') === 'recovery' || 
                      hashParams.get('type') === 'recovery' ||
                      urlParams.has('access_token') || 
                      hashParams.has('access_token') ||
                      urlParams.has('token_hash') ||
                      hashParams.has('token_hash');
    
    if (isRecovery) {
      setShowChangePasswordModal(true);
      // Clean up URL parameters
      window.history.replaceState({}, '', '/dashboard');
    }
  }, [toast]);

  const verifyPayment = async (sessionId: string, productId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('verify-payment', {
        body: { sessionId, productId }
      });

      if (error) {
        toast({
          title: "Payment Verification Failed",
          description: "Unable to verify payment status. Please contact support.",
          variant: "destructive",
        });
        return;
      }

      if (data?.paymentStatus === 'completed') {
        toast({
          title: "Payment Verified!",
          description: "Your payment has been verified and your product is now being reviewed.",
          variant: "default",
        });
        // Reload products to show updated status
        loadProducts();
      } else {
        toast({
          title: "Payment Pending",
          description: "Your payment is still being processed. Please check back later.",
          variant: "default",
        });
      }
    } catch (error) {
      toast({
        title: "Verification Error",
        description: "Something went wrong while verifying payment.",
        variant: "destructive",
      });
    }
  };

  // Load user's products when component mounts or user changes
  useEffect(() => {
    if (user) {
      loadProducts();
    }
  }, [user]);

  const loadProducts = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('user_id', user.id)
        // Show all products, not just completed payments
        .order('created_at', { ascending: false });

      if (error) {
        return;
      }

      const transformedProducts: Product[] = data.map(item => ({
        id: item.id,
        productName: item.product_name,
        industry: item.industry,
        uploadDate: new Date(item.created_at).toLocaleDateString(),
        status: item.status as 'waiting-review' | 'approved' | 'rejected' | 'payment-pending' | 'assigned',
        labelImage: null, // We'll handle image loading separately
        labelImageUrl: item.label_image_url,
        paymentStatus: item.payment_status as 'pending' | 'completed' | 'failed', // Add payment status for display
        stripeSessionId: item.stripe_session_id // Add session ID for verification
      }));

      setProducts(transformedProducts);
      
      // Fallback: If there are pending payments without session_id, reconcile with Stripe
      const hasPending = transformedProducts.some(p => p.paymentStatus === 'pending');
      if (hasPending) {
        try {
          const { data, error } = await supabase.functions.invoke('sync-payments');
          if (!error && data?.updated > 0) {
            // Reload after reconciliation
            await loadProducts();
            return;
          }
        } catch (e) {
          // ignore
        }
      }

    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleProductSubmitted = async (productData: ProductFormData): Promise<{ productId: string; product: Product }> => {
    if (!user) {
      throw new Error('No user available, cannot create product');
    }

    try {
      // If we're editing, update the existing product
      if (editingProduct) {
        const result = await handleUpdateProduct(productData);
        return result || { productId: editingProduct.id, product: editingProduct };
      }

      // Otherwise, create a new product
      // Upload image to storage if provided
      let imageUrl = null;
      if (productData.labelImage) {
        const fileExt = productData.labelImage.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('product-labels')
          .upload(fileName, productData.labelImage);

        if (uploadError) {
        } else {
          const { data: urlData } = supabase.storage
            .from('product-labels')
            .getPublicUrl(fileName);
          imageUrl = urlData.publicUrl;
        }
      }

      // Save product to database with pending payment status
      const { data, error } = await supabase
        .from('products')
        .insert({
          user_id: user.id,
          product_name: productData.productName,
          industry: productData.industry,
          label_image_url: imageUrl,
          label_image_name: productData.labelImage?.name,
          status: 'payment-pending',
          payment_status: 'pending'
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to save product: ${error.message}`);
      }

      // Do not add to local state yet to avoid showing unpaid products
      // Return the created product id for checkout linkage
      return { productId: data.id, product: { id: data.id } as Product };
    } catch (error) {
      throw error;
    }
  };

  const handleUpdateProduct = async (productData: ProductFormData): Promise<{ productId: string; product: Product } | undefined> => {
    if (!user || !editingProduct) return;

    try {
      // Upload new image if provided
      let imageUrl = editingProduct.labelImageUrl; // Keep existing image by default
      if (productData.labelImage) {
        const fileExt = productData.labelImage.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('product-labels')
          .upload(fileName, productData.labelImage);

        if (uploadError) {
        } else {
          const { data: urlData } = supabase.storage
            .from('product-labels')
            .getPublicUrl(fileName);
          imageUrl = urlData.publicUrl;
        }
      }

      // Update product in database
      const { data, error } = await supabase
        .from('products')
        .update({
          product_name: productData.productName,
          industry: productData.industry,
          label_image_url: imageUrl,
          label_image_name: productData.labelImage?.name || editingProduct.labelImage?.name,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingProduct.id)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) {
        return;
      }

      // Update local state
      const updatedProduct: Product = {
        id: data.id,
        productName: data.product_name,
        industry: data.industry,
        uploadDate: new Date(data.created_at).toLocaleDateString(),
        status: data.status as 'waiting-review' | 'approved' | 'rejected',
        labelImage: productData.labelImage || editingProduct.labelImage,
        labelImageUrl: data.label_image_url
      };
      
      setProducts(prev => prev.map(product => 
        product.id === editingProduct.id ? updatedProduct : product
      ));
      
      return { productId: updatedProduct.id, product: updatedProduct };
    } catch (error) {
      return undefined;
    }
  };

  const handleViewLabel = (product: Product) => {
    setViewingProduct(product);
  };

  const handleViewReport = (product: Product) => {
    setViewingReport(product);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setShowUploadForm(true);
  };

  const handleCloseImageView = () => {
    setViewingProduct(null);
  };

  const handleCloseReportView = () => {
    setViewingReport(null);
  };

  const handleUploadClick = () => {
    setShowUploadForm(true);
  };

  const handleCloseForm = () => {
    setShowUploadForm(false);
  };

  const handleFormSubmit = async (data: ProductFormData) => {
    // Create the product immediately when form is submitted
    const result = await handleProductSubmitted(data);
    
    // Close the upload form after product creation
    setShowUploadForm(false);
    setEditingProduct(null); // Clear editing state
    
    return result;
  };

  const handleDeleteProduct = async (productToDelete: Product) => {
    if (!user) return;

    try {
      // Delete from database
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productToDelete.id)
        .eq('user_id', user.id);

      if (error) {
        return;
      }

      // Delete image from storage if exists
      if (productToDelete.labelImageUrl) {
        const fileName = productToDelete.labelImageUrl.split('/').pop();
        if (fileName) {
          await supabase.storage
            .from('product-labels')
            .remove([`${user.id}/${fileName}`]);
        }
      }

      // Remove from local state
      setProducts(prev => prev.filter(product => product.id !== productToDelete.id));
    } catch (error) {
    }
  };

  return (
    <DashboardLayout>
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-lg">Loading your products...</div>
        </div>
      ) : products.length === 0 ? (
        <WelcomeSection onProductSubmitted={handleProductSubmitted as (productData: ProductFormData) => Promise<{ productId: string; product: Product }>} />
      ) : (
        <div className="w-full h-full flex flex-col overflow-y-auto">
          <ProductsGrid 
            products={products} 
            onViewLabel={handleViewLabel}
            onViewReport={handleViewReport}
            onEdit={handleEditProduct}
            onUploadClick={handleUploadClick}
            onDeleteProduct={handleDeleteProduct}
            onRefreshProducts={loadProducts}
          />
        </div>
      )}
      
      {showUploadForm && (
        <div className="fixed inset-0 z-50">
          <UploadForm 
            onClose={() => {
              setShowUploadForm(false);
              setEditingProduct(null);
            }}
            onSubmit={handleFormSubmit}
            editingProduct={editingProduct}
          />
        </div>
      )}

      {viewingProduct && viewingProduct.labelImageUrl && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={handleCloseImageView}
        >
          {/* Top right controls */}
          <div className="absolute top-4 right-4 flex gap-2 z-20">
            <button
              onClick={() => {
                if (viewingProduct.labelImageUrl) {
                  const link = document.createElement('a');
                  link.href = viewingProduct.labelImageUrl;
                  link.download = `${viewingProduct.productName}-label.png`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }
              }}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center shadow-lg transition-all duration-200"
              aria-label="Download image"
            >
              <Download size={20} />
            </button>
            <button
              onClick={handleCloseImageView}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center shadow-lg transition-all duration-200"
              aria-label="Close image view"
            >
              <X size={20} />
            </button>
          </div>

          <div 
            className="relative max-w-4xl max-h-[90vh] bg-card rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <ScrollArea className="h-[calc(90vh-8rem)]">
              <div className="p-2">
                <img
                  src={viewingProduct.labelImageUrl}
                  alt={`Label for ${viewingProduct.productName}`}
                  className="w-full h-auto object-contain rounded-lg"
                />
              </div>
            </ScrollArea>
            <div className="p-4 bg-card border-t">
              <h3 className="text-lg font-medium text-card-foreground">{viewingProduct.productName}</h3>
              <p className="text-sm text-muted-foreground">{viewingProduct.industry}</p>
            </div>
          </div>
        </div>
      )}

      <ChangePasswordModal 
        isOpen={showChangePasswordModal} 
        onClose={() => setShowChangePasswordModal(false)} 
      />

      <ProductReportModal
        productId={viewingReport?.id || null}
        isOpen={!!viewingReport}
        onClose={handleCloseReportView}
      />
    </DashboardLayout>
  );
};

export default Dashboard;
