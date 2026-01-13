import React, { useState, useEffect } from 'react';
import { X, FileText, Calendar, User, Building, Brain, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ReportDetailModalProps {
  reportId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

interface ReportDetails {
  id: string;
  product_name: string;
  industry: string;
  created_at: string;
  updated_at: string;
  status: 'approved' | 'rejected';
  reviewer_comments?: string;
  label_image_url?: string;
  label_image_name?: string;
  submitter_name?: string;
  submitter_email?: string;
  ai_report?: string | null;
  ai_generated_at?: string | null;
}

export const ReportDetailModal: React.FC<ReportDetailModalProps> = ({
  reportId,
  isOpen,
  onClose,
}) => {
  const [report, setReport] = useState<ReportDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && reportId) {
      loadReportDetails();
    }
  }, [isOpen, reportId]);

  const loadReportDetails = async () => {
    if (!reportId) return;

    try {
      setLoading(true);

      // Get the product details
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', reportId)
        .single();

      if (productError) {
        console.error('Error loading product:', productError);
        return;
      }

      // Get the submitter profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('name, email')
        .eq('user_id', product.user_id)
        .single();

      if (profileError) {
        console.error('Error loading profile:', profileError);
      }

      setReport({
        id: product.id,
        product_name: product.product_name,
        industry: product.industry,
        created_at: product.created_at,
        updated_at: product.updated_at,
        status: product.status as 'approved' | 'rejected',
        reviewer_comments: product.reviewer_comments,
        label_image_url: product.label_image_url,
        label_image_name: product.label_image_name,
        submitter_name: profile?.name,
        submitter_email: profile?.email,
        ai_report: product.ai_report,
        ai_generated_at: product.ai_generated_at,
      });
    } catch (error) {
      console.error('Error loading report details:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const generateReportNumber = (id: string) => {
    const shortId = id.substring(0, 6).toUpperCase();
    return `R${shortId}`;
  };

  const generateAIReport = async () => {
    if (!reportId || !report) return;

    try {
      setGeneratingAI(true);
      const { data, error } = await supabase.functions.invoke('generate-ai-report', {
        body: { productId: reportId }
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

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Report Details - {report ? generateReportNumber(report.id) : 'Loading...'}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading report details...</div>
          </div>
        ) : report ? (
          <div className="space-y-6">
            {/* Report Status */}
            <div className="flex items-center justify-between">
              <Badge 
                variant={report.status === 'rejected' ? 'destructive' : 'secondary'}
                className={`text-sm px-3 py-1 ${
                  report.status === 'rejected' 
                    ? 'bg-red-100 text-red-800 hover:bg-red-100' 
                    : 'bg-green-100 text-green-800 hover:bg-green-100'
                }`}
              >
                {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
              </Badge>
              <div className="text-sm text-muted-foreground">
                Reviewed on {formatDate(report.updated_at)}
              </div>
            </div>

            {/* Product Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Product Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Product Name</label>
                    <p className="text-foreground">{report.product_name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Industry</label>
                    <p className="text-foreground">{report.industry}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Submitter Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Submitted By
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Name</label>
                    <p className="text-foreground">{report.submitter_name || 'Unknown'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="text-foreground">{report.submitter_email || 'Not available'}</p>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Submission Date</label>
                  <p className="text-foreground">{formatDate(report.created_at)}</p>
                </div>
              </CardContent>
            </Card>

            {/* Label Image */}
            {report.label_image_url && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Product Label</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      File: {report.label_image_name || 'label-image'}
                    </p>
                    <div className="border border-border rounded-lg overflow-hidden">
                      <img
                        src={report.label_image_url}
                        alt="Product label"
                        className="w-full max-w-md mx-auto h-auto"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Unified Report - AI Generated & Human Amended */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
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
              <CardContent>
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

            {/* Actions */}
            <div className="flex justify-end pt-4">
              <Button onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Report not found</div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};