import React, { useState, useEffect } from 'react';
import { Eye, CheckCircle, XCircle, MessageSquare, Download, X, FileText, Zap, Edit, Brain, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import jsPDF from 'jspdf';

interface AssignedProduct {
  id: string;
  product_name: string;
  industry: string;
  created_at: string;
  status: string;
  label_image_url?: string;
  assigned_at: string;
  reviewer_comments?: string;
  submitter_name?: string;
  submitter_email?: string;
  ai_report?: string | null;
  ai_generated_at?: string | null;
}

export const AssignedLabelsView: React.FC = () => {
  const [products, setProducts] = useState<AssignedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingProduct, setReviewingProduct] = useState<AssignedProduct | null>(null);
  const [reviewComments, setReviewComments] = useState('');
  const [processing, setProcessing] = useState(false);
  const [viewingImage, setViewingImage] = useState<{url: string, product: AssignedProduct} | null>(null);
  const [viewingReport, setViewingReport] = useState<AssignedProduct | null>(null);
  const [editingReport, setEditingReport] = useState(false);
  const [editableReport, setEditableReport] = useState('');
  const [generatingAI, setGeneratingAI] = useState<Set<string>>(new Set());
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (user) {
      loadAssignedProducts();
    }
  }, [user]);

  const loadAssignedProducts = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Load products assigned to current reviewer that are still pending review
      const { data: productsData, error } = await supabase
        .from('products')
        .select('*')
        .eq('assigned_reviewer_id', user.id)
        .eq('status', 'assigned') // Only show items still pending review
        .order('assigned_at', { ascending: false });

      // Load profiles separately
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('user_id, name, email');

      if (error) {
        console.error('Error loading assigned products:', error);
        toast({
          title: "Error loading assigned labels",
          description: error.message,
          variant: "destructive"
        });
        return;
      }

      const transformedProducts: AssignedProduct[] = (productsData || []).map(item => ({
        id: item.id,
        product_name: item.product_name,
        industry: item.industry,
        created_at: item.created_at,
        status: item.status,
        label_image_url: item.label_image_url,
        assigned_at: item.assigned_at,
        reviewer_comments: item.reviewer_comments,
        submitter_name: (item as any).submitter?.name,
        submitter_email: (item as any).submitter?.email,
        ai_report: item.ai_report,
        ai_generated_at: item.ai_generated_at
      }));

      setProducts(transformedProducts);
    } catch (error) {
      console.error('Error loading assigned products:', error);
      toast({
        title: "Error",
        description: "Failed to load assigned labels",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmit = async (decision: 'approved' | 'rejected') => {
    if (!reviewingProduct || !user) return;

    try {
      setProcessing(true);

      // Update product status and comments
      const { error: updateError } = await supabase
        .from('products')
        .update({
          status: decision,
          reviewer_comments: reviewComments,
          updated_at: new Date().toISOString()
        })
        .eq('id', reviewingProduct.id);

      if (updateError) {
        throw updateError;
      }

      // Update assignment record
      const { error: assignmentError } = await supabase
        .from('label_assignments')
        .update({
          status: decision,
          reviewer_comments: reviewComments,
          completed_at: new Date().toISOString()
        })
        .eq('product_id', reviewingProduct.id)
        .eq('reviewer_id', user.id);

      if (assignmentError) {
        console.error('Assignment update error:', assignmentError);
      }

      // Send notification to user
      await supabase.functions.invoke('send-review-notification', {
        body: {
          user_email: reviewingProduct.submitter_email,
          user_name: reviewingProduct.submitter_name,
          product_name: reviewingProduct.product_name,
          decision: decision,
          comments: reviewComments
        }
      });

      toast({
        title: "Review submitted",
        description: `Label ${decision} successfully`,
      });

      // Close dialog and reload data
      setReviewingProduct(null);
      setReviewComments('');
      loadAssignedProducts();
    } catch (error) {
      console.error('Error submitting review:', error);
      toast({
        title: "Review failed",
        description: error instanceof Error ? error.message : "Failed to submit review",
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReportDecision = async (decision: 'approved' | 'rejected') => {
    if (!viewingReport || !user) return;

    try {
      setProcessing(true);

      // Update product status
      const { error: updateError } = await supabase
        .from('products')
        .update({
          status: decision,
          reviewer_comments: editableReport || generateReportContent(viewingReport),
          updated_at: new Date().toISOString()
        })
        .eq('id', viewingReport.id);

      if (updateError) {
        throw updateError;
      }

      // Update assignment record
      const { error: assignmentError } = await supabase
        .from('label_assignments')
        .update({
          status: decision,
          reviewer_comments: editableReport || generateReportContent(viewingReport),
          completed_at: new Date().toISOString()
        })
        .eq('product_id', viewingReport.id)
        .eq('reviewer_id', user.id);

      if (assignmentError) {
        console.error('Assignment update error:', assignmentError);
      }

      // Send notification to user
      await supabase.functions.invoke('send-review-notification', {
        body: {
          user_email: viewingReport.submitter_email,
          user_name: viewingReport.submitter_name,
          product_name: viewingReport.product_name,
          decision: decision,
          comments: editableReport || generateReportContent(viewingReport)
        }
      });

      toast({
        title: "Review submitted",
        description: `Report ${decision} successfully`,
      });

      // Close modal and reload data
      setViewingReport(null);
      setEditingReport(false);
      setEditableReport('');
      loadAssignedProducts();
    } catch (error) {
      console.error('Error submitting review:', error);
      toast({
        title: "Review failed",
        description: error instanceof Error ? error.message : "Failed to submit review",
        variant: "destructive"
      });
    } finally {
      setProcessing(false);
    }
  };

  const generateReportContent = (product: AssignedProduct | null) => {
    if (!product) return '';
    
    // If AI report exists, use it as the primary content
    if (product.ai_report) {
      return `AI-GENERATED COMPLIANCE REPORT

Product: ${product.product_name}
Industry: ${product.industry}
Generated: ${product.ai_generated_at ? new Date(product.ai_generated_at).toLocaleDateString('en-GB') : 'Unknown'}

${product.ai_report}

---

Manual Review Comments: ${product.reviewer_comments || 'No manual comments added yet.'}`;
    }
    
    // Fallback to simple message if no AI report exists yet
    return `Analysis yet to be run.

Please click "Generate with AI" to create an automated compliance report for this product.`;
  };

  const downloadReportAsPDF = (product: AssignedProduct | null) => {
    if (!product) return;

    const doc = new jsPDF();
    const reportContent = generateReportContent(product);
    
    // Set up PDF
    doc.setFontSize(16);
    doc.text('Product Label Review Report', 20, 30);
    
    doc.setFontSize(12);
    const lines = doc.splitTextToSize(reportContent, 170);
    doc.text(lines, 20, 50);
    
    // Save the PDF
    doc.save(`${product.product_name}-review-report.pdf`);
    
    toast({
      title: "Report downloaded",
      description: "PDF report has been saved to your downloads folder."
    });
  };

  const generateAIReport = async (productId: string) => {
    try {
      setGeneratingAI(prev => new Set(prev).add(productId));
      
      toast({
        title: "Generating AI Report",
        description: "Analyzing the product label with AI...",
      });

      const { data, error } = await supabase.functions.invoke('generate-ai-report', {
        body: { productId }
      });

      if (error) {
        console.error('Supabase function error:', error);
        throw error;
      }

      if (data?.error) {
        console.error('Edge function returned error:', data.error);
        throw new Error(data.error);
      }
      
      // Reload the products to get the updated AI report
      await loadAssignedProducts();
      
      toast({
        title: "Success",
        description: "AI report generated successfully! Check the View Report section.",
      });
    } catch (error) {
      console.error('Error generating AI report:', error);
      
      let errorMessage = "Failed to generate AI report";
      
      // Provide more specific error messages
      if (error.message?.includes('OpenAI API key')) {
        errorMessage = "OpenAI API key not configured. Please set it in Gen AI Configuration.";
      } else if (error.message?.includes('Failed to fetch')) {
        errorMessage = "Network error. Please check your connection and try again.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setGeneratingAI(prev => {
        const newSet = new Set(prev);
        newSet.delete(productId);
        return newSet;
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'assigned':
        return <Badge variant="default">Pending Review</Badge>;
      case 'approved':
        return <Badge variant="default" className="bg-green-100 text-green-800">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'waiting-review':
        return <Badge variant="outline">Waiting Review</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading your assigned labels...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Your Assigned Labels</h2>
          <p className="text-muted-foreground">Review labels assigned to you</p>
        </div>
        <div className="text-sm text-muted-foreground">
          Total: {products.length} assignments
        </div>
      </div>

      <div className="grid gap-4">
        {products.map((product) => (
          <Card key={product.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Product Info */}
                <div>
                  <h3 className="font-semibold">{product.product_name}</h3>
                  <p className="text-sm text-muted-foreground">{product.industry}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Assigned: {new Date(product.assigned_at).toLocaleDateString()}
                  </p>
                </div>

                {/* Submitter Info */}
                <div>
                  <p className="text-sm font-medium">Submitted by</p>
                  <p className="text-sm">{product.submitter_name}</p>
                  <p className="text-xs text-muted-foreground">{product.submitter_email}</p>
                </div>

                {/* Status */}
                <div>
                  <div className="mb-2">{getStatusBadge(product.status)}</div>
                  {product.reviewer_comments && (
                    <div className="text-xs text-muted-foreground">
                      <MessageSquare className="w-3 h-3 inline mr-1" />
                      Comments added
                    </div>
                  )}
                  {product.ai_report && (
                    <div className="text-xs text-green-600 flex items-center gap-1">
                      <Brain className="w-3 h-3" />
                      AI Report Generated
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-start gap-2 flex-wrap">
                  {product.label_image_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setViewingImage({url: product.label_image_url!, product})}
                      className="flex-1 min-w-0 sm:flex-initial"
                    >
                      <Eye className="w-4 h-4 mr-1 flex-shrink-0" />
                      <span className="truncate sm:block">View Label</span>
                    </Button>
                  )}

                  {product.label_image_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => generateAIReport(product.id)}
                      disabled={generatingAI.has(product.id)}
                      className="relative flex-1 min-w-0 sm:flex-initial"
                    >
                      {generatingAI.has(product.id) ? (
                        <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
                          <span className="animate-pulse truncate text-xs sm:text-sm">
                            <span className="hidden sm:inline">Generating AI Report...</span>
                            <span className="sm:hidden">Generating...</span>
                          </span>
                        </div>
                      ) : product.ai_report ? (
                        <>
                          <Brain className="w-4 h-4 mr-1 flex-shrink-0 text-green-600" />
                          <span className="truncate text-xs sm:text-sm">
                            <span className="hidden sm:inline">Regenerate AI Report</span>
                            <span className="sm:hidden">Regenerate</span>
                          </span>
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 mr-1 flex-shrink-0" />
                          <span className="truncate text-xs sm:text-sm">
                            <span className="hidden sm:inline">Generate Report with AI</span>
                            <span className="sm:hidden">Generate AI</span>
                          </span>
                        </>
                      )}
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingReport(product)}
                    className="flex-1 min-w-0 sm:flex-initial"
                  >
                    <FileText className="w-4 h-4 mr-1 flex-shrink-0" />
                    <span className="truncate sm:block">View Report</span>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {products.length === 0 && (
        <Card className="p-8 text-center">
          <CardHeader>
            <CardTitle>No Assigned Labels</CardTitle>
            <CardDescription>
              You don't have any labels assigned for review at the moment.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Review Dialog */}
      <Dialog open={!!reviewingProduct} onOpenChange={() => setReviewingProduct(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Review Label: {reviewingProduct?.product_name}</DialogTitle>
            <DialogDescription>
              Industry: {reviewingProduct?.industry} | Submitted by: {reviewingProduct?.submitter_name}
            </DialogDescription>
          </DialogHeader>
          
          {reviewingProduct?.label_image_url && (
            <div className="my-4">
              <img
                src={reviewingProduct.label_image_url}
                alt={`Label for ${reviewingProduct.product_name}`}
                className="max-w-full max-h-96 object-contain mx-auto border rounded"
              />
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Review Comments</label>
              <Textarea
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder="Add your review comments here..."
                rows={4}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setReviewingProduct(null)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleReviewSubmit('rejected')}
              disabled={processing}
            >
              <XCircle className="w-4 h-4 mr-1" />
              Reject
            </Button>
            <Button
              onClick={() => handleReviewSubmit('approved')}
              disabled={processing}
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Approve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Viewing Modal - matching user dashboard style */}
      {viewingImage && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setViewingImage(null)}
        >
          {/* Top right controls */}
          <div className="absolute top-4 right-4 flex gap-2 z-20">
            <button
              onClick={() => {
                if (viewingImage) {
                  const link = document.createElement('a');
                  link.href = viewingImage.url;
                  link.download = `${viewingImage.product.product_name}-label.png`;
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
              onClick={() => setViewingImage(null)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center shadow-lg transition-all duration-200"
              aria-label="Close image view"
            >
              <X size={20} />
            </button>
          </div>

          <div 
            className="relative max-w-4xl max-h-[90vh] bg-card rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={viewingImage.url}
              alt="Label"
              className="max-w-full max-h-full object-contain rounded-lg"
            />
          </div>
        </div>
      )}

      {/* Report Viewing Modal - matching the uploaded image style */}
      {viewingReport && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          onClick={() => setViewingReport(null)}
        >
          <div 
            className="relative max-w-6xl w-full max-h-[90vh] bg-card rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b bg-muted/50">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setViewingReport(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ← Report Review / Report-R099128
                </button>
              </div>
              <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => generateAIReport(viewingReport?.id || '')}
                    disabled={generatingAI.has(viewingReport?.id || '') || !viewingReport?.label_image_url}
                  >
                    {generatingAI.has(viewingReport?.id || '') ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span className="animate-pulse">Generating AI Report...</span>
                      </div>
                    ) : viewingReport?.ai_report ? (
                      <>
                        <Brain className="w-4 h-4 mr-1 text-green-600" />
                        Regenerate AI Report
                      </>
                    ) : (
                      <>
                        <Brain className="w-4 h-4 mr-1" />
                        Generate Report with AI
                      </>
                    )}
                  </Button>
                <button
                  onClick={() => setViewingReport(null)}
                  className="p-2 hover:bg-muted rounded-full"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left side - Report details */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <Badge variant="default" className="bg-green-100 text-green-800">Normal</Badge>
                    <h1 className="text-2xl font-bold">Report</h1>
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold mb-2">Report-R099128</h2>
                    <p className="text-muted-foreground">{viewingReport.product_name}</p>
                  </div>

                  {/* Approve/Reject Actions */}
                  {viewingReport.status === 'assigned' && (
                    <div className="flex gap-4 mb-6">
                      <Button 
                        variant="outline" 
                        className="flex-1"
                        onClick={() => handleReportDecision('rejected')}
                        disabled={processing}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                      <Button 
                        className="flex-1"
                        onClick={() => handleReportDecision('approved')}
                        disabled={processing}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                    </div>
                  )}

                  {/* Show status if already reviewed */}
                  {viewingReport.status !== 'assigned' && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-muted">
                        <Badge variant={viewingReport.status === 'approved' ? 'default' : 'destructive'}>
                          {viewingReport.status === 'approved' ? 'Approved' : 'Rejected'}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          Review completed
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    <h3 className="font-semibold">Detail</h3>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Client</p>
                        <p>Jhon Doe</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Industry</p>
                        <p>{viewingReport.industry}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-muted-foreground text-sm">Upload date</p>
                      <p className="text-sm">{new Date(viewingReport.created_at).toLocaleDateString('en-GB')}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold">Label</h3>
                    {viewingReport.label_image_url && (
                      <div className="space-y-2">
                        <img
                          src={viewingReport.label_image_url}
                          alt={`Label for ${viewingReport.product_name}`}
                          className="w-full max-w-sm border rounded-lg"
                        />
                      </div>
                    )}
                  </div>

                </div>

                {/* Right side - Report content (editable) */}
                <div className="bg-white p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      {viewingReport?.ai_report ? 'AI-Generated Report' : 'Generated Report'}
                      {viewingReport?.ai_report && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                          AI Powered
                        </span>
                      )}
                    </h3>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        if (editingReport) {
                          setEditingReport(false);
                          toast({
                            title: "Report updated",
                            description: "Your changes have been saved."
                          });
                        } else {
                          setEditingReport(true);
                          setEditableReport(generateReportContent(viewingReport));
                        }
                      }}
                    >
                      <Edit className="w-4 h-4 mr-1" />
                      {editingReport ? 'Save Changes' : 'Edit Report'}
                    </Button>
                  </div>
                  
                  {editingReport ? (
                    <div className="space-y-2">
                      <Textarea
                        value={editableReport}
                        onChange={(e) => setEditableReport(e.target.value)}
                        className="min-h-[500px] text-sm font-mono"
                        placeholder="Edit the report content..."
                      />
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setEditingReport(false);
                            setEditableReport(generateReportContent(viewingReport));
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <pre className="text-sm font-mono whitespace-pre-wrap">{editableReport || generateReportContent(viewingReport)}</pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};