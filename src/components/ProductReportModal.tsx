import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { FileText, Calendar, User, Building, Brain, Loader2 } from 'lucide-react';

interface ProductReportModalProps {
  productId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

interface ProductReport {
  id: string;
  product_name: string;
  industry: string;
  status: string;
  reviewer_comments: string | null;
  label_image_url: string | null;
  created_at: string;
  updated_at: string;
  submitter_name: string;
  submitter_email: string;
  reviewer_name?: string;
  reviewer_email?: string;
  ai_report?: string | null;
  ai_generated_at?: string | null;
}

export const ProductReportModal: React.FC<ProductReportModalProps> = ({
  productId,
  isOpen,
  onClose
}) => {
  const [report, setReport] = useState<ProductReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Check if user can see AI features (reviewers and admins only)
  const canUseAI = user?.role === 'reviewer' || user?.role === 'admin';

  useEffect(() => {
    if (isOpen && productId) {
      loadProductReport();
    }
  }, [isOpen, productId]);

  const loadProductReport = async () => {
    if (!productId) return;

    try {
      setLoading(true);
      
      // Get product details
      const { data: productData, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .single();

      if (productError) {
        console.error('Error loading product report:', productError);
        return;
      }

      // Get submitter profile
      const { data: submitterProfile } = await supabase
        .from('profiles')
        .select('name, email')
        .eq('user_id', productData.user_id)
        .single();

      // Get reviewer profile if assigned
      let reviewerProfile = null;
      if (productData.assigned_reviewer_id) {
        const { data } = await supabase
          .from('profiles')
          .select('name, email')
          .eq('user_id', productData.assigned_reviewer_id)
          .single();
        reviewerProfile = data;
      }

      if (productData) {
        const transformedReport: ProductReport = {
          id: productData.id,
          product_name: productData.product_name,
          industry: productData.industry,
          status: productData.status,
          reviewer_comments: productData.reviewer_comments,
          label_image_url: productData.label_image_url,
          created_at: productData.created_at,
          updated_at: productData.updated_at,
          submitter_name: submitterProfile?.name || 'Unknown',
          submitter_email: submitterProfile?.email || 'Unknown',
          reviewer_name: reviewerProfile?.name,
          reviewer_email: reviewerProfile?.email,
          ai_report: productData.ai_report,
          ai_generated_at: productData.ai_generated_at
        };

        setReport(transformedReport);
      }
    } catch (error) {
      console.error('Error loading product report:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'waiting-review':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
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

  const generateAIReport = async () => {
    if (!productId || !report) return;

    try {
      setGeneratingAI(true);
      const { data, error } = await supabase.functions.invoke('generate-ai-report', {
        body: { productId }
      });

      if (error) {
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      // Update the local state immediately with the generated report
      if (data.success && data.report) {
        setReport(prev => prev ? {
          ...prev,
          ai_report: data.report,
          ai_generated_at: new Date().toISOString()
        } : null);
      }
      
      toast({
        title: "Success",
        description: "AI report generated successfully",
      });
    } catch (error) {
      console.error('Error generating AI report:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate AI report",
        variant: "destructive",
      });
    } finally {
      setGeneratingAI(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Product Report
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <p className="text-muted-foreground">Loading report...</p>
          </div>
        ) : report ? (
          <div className="space-y-6">
            {/* Product Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Product Information
                  </span>
                  <Badge className={getStatusColor(report.status)}>
                    {getStatusLabel(report.status)}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="font-medium text-sm text-muted-foreground">Product Name</p>
                    <p className="text-lg font-semibold">{report.product_name}</p>
                  </div>
                  <div>
                    <p className="font-medium text-sm text-muted-foreground">Industry</p>
                    <p className="text-lg">{report.industry}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm text-muted-foreground">Submitted by</p>
                      <p>{report.submitter_name}</p>
                      <p className="text-sm text-muted-foreground">{report.submitter_email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm text-muted-foreground">Submitted on</p>
                      <p>{formatDate(report.created_at)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Product Label */}
            {report.label_image_url && (
              <Card>
                <CardHeader>
                  <CardTitle>Product Label</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-center">
                    <img 
                      src={report.label_image_url} 
                      alt="Product Label"
                      className="max-w-full max-h-96 object-contain rounded-lg border"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Unified Report - AI Generated & Human Amended (Only for reviewers/admins) */}
            {canUseAI && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      Compliance Report
                    </span>
                    {report.label_image_url && !report.ai_report && (
                      <Button 
                        onClick={generateAIReport}
                        disabled={generatingAI}
                        size="sm"
                        className="flex items-center gap-2"
                      >
                        {generatingAI ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Brain className="h-4 w-4" />
                            Generate Report with AI
                          </>
                        )}
                      </Button>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {report.ai_report || report.reviewer_comments ? (
                    <div className="space-y-4">
                      {/* Report Status Indicators */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground border-b pb-3">
                        {report.ai_generated_at && (
                          <div className="flex items-center gap-1">
                            <Brain className="h-4 w-4" />
                            <span>AI Generated: {formatDate(report.ai_generated_at)}</span>
                          </div>
                        )}
                        {report.reviewer_comments && (
                          <div className="flex items-center gap-1">
                            <User className="h-4 w-4" />
                            <span>Human Reviewed</span>
                          </div>
                        )}
                      </div>

                      {/* The Unified Report Content */}
                      <div className="bg-muted p-4 rounded-lg">
                        <div className="prose prose-sm max-w-none">
                          <pre className="whitespace-pre-wrap font-sans text-sm">
                            {report.reviewer_comments || report.ai_report}
                          </pre>
                        </div>
                      </div>

                      {/* Show both if they exist and are different */}
                      {report.ai_report && report.reviewer_comments && report.ai_report !== report.reviewer_comments && (
                        <details className="mt-4">
                          <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                            View Original AI Report
                          </summary>
                          <div className="mt-2 bg-muted/50 p-3 rounded text-sm">
                            <pre className="whitespace-pre-wrap font-sans">{report.ai_report}</pre>
                          </div>
                        </details>
                      )}
                    </div>
                  ) : (
                    <div className="bg-muted p-4 rounded-lg text-center">
                      <p className="text-muted-foreground mb-3">
                        {report.label_image_url 
                          ? 'No compliance report available yet. Click the button above to generate an AI report.' 
                          : 'No label image available for analysis.'}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Review Status for Regular Users */}
            {!canUseAI && (
              <Card>
                <CardHeader>
                  <CardTitle>Review Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {report.reviewer_name && (
                    <div className="flex items-center gap-2 mb-4">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm text-muted-foreground">Reviewed by</p>
                        <p>{report.reviewer_name}</p>
                        <p className="text-sm text-muted-foreground">{report.reviewer_email}</p>
                      </div>
                    </div>
                  )}

                  {report.reviewer_comments ? (
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="font-medium text-sm text-muted-foreground mb-2">Review Comments</p>
                      <p className="whitespace-pre-wrap">{report.reviewer_comments}</p>
                    </div>
                  ) : (
                    <div className="bg-muted p-4 rounded-lg text-center">
                      <p className="text-muted-foreground">
                        {report.status === 'waiting-review' 
                          ? 'This product is still awaiting review.' 
                          : 'No review comments available.'}
                      </p>
                    </div>
                  )}

                  {report.status !== 'waiting-review' && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>Review completed on {formatDate(report.updated_at)}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="flex justify-end">
              <Button onClick={onClose}>Close</Button>
            </div>
          </div>
        ) : (
          <div className="flex justify-center items-center py-8">
            <p className="text-muted-foreground">Report not found</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};