import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ReportDetailModal } from './ReportDetailModal';

interface HistoricalReport {
  id: string;
  product_name: string;
  industry: string;
  created_at: string;
  updated_at: string;
  status: 'approved' | 'rejected';
  submitter_name?: string;
  submitter_email?: string;
}

export const ReportHistoryTable: React.FC = () => {
  const [historicalReports, setHistoricalReports] = useState<HistoricalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [sortBy, setSortBy] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadHistoricalReports();
    }
  }, [user, currentPage, rowsPerPage, sortBy, filterStatus]);

  const loadHistoricalReports = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // First get the products
      let productQuery = supabase
        .from('products')
        .select('*')
        .eq('assigned_reviewer_id', user.id)
        .in('status', ['approved', 'rejected']);

      // Apply status filter
      if (filterStatus && filterStatus !== 'all') {
        productQuery = productQuery.eq('status', filterStatus);
      }

      // Apply sorting
      if (sortBy === 'date_asc') {
        productQuery = productQuery.order('created_at', { ascending: true });
      } else if (sortBy === 'date_desc') {
        productQuery = productQuery.order('created_at', { ascending: false });
      } else if (sortBy === 'product_asc') {
        productQuery = productQuery.order('product_name', { ascending: true });
      } else if (sortBy === 'product_desc') {
        productQuery = productQuery.order('product_name', { ascending: false });
      } else {
        productQuery = productQuery.order('updated_at', { ascending: false });
      }

      const { data: products, error: productError } = await productQuery;

      if (productError) {
        console.error('Error loading products:', productError);
        return;
      }

      // Get user profiles for submitters
      const userIds = [...new Set(products?.map(p => p.user_id) || [])];
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, name, email')
        .in('user_id', userIds);

      if (profileError) {
        console.error('Error loading profiles:', profileError);
      }

      // Create a map of user profiles for quick lookup
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      const transformedData: HistoricalReport[] = (products || []).map(item => {
        const submitter = profileMap.get(item.user_id);
        return {
          id: item.id,
          product_name: item.product_name,
          industry: item.industry,
          created_at: item.created_at,
          updated_at: item.updated_at,
          status: item.status as 'approved' | 'rejected',
          submitter_name: submitter?.name,
          submitter_email: submitter?.email,
        };
      });

      setHistoricalReports(transformedData);
    } catch (error) {
      console.error('Error loading historical reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const generateReportNumber = (id: string) => {
    // Generate a report number based on the ID
    const shortId = id.substring(0, 6).toUpperCase();
    return `R${shortId}`;
  };

  const handleViewReport = (reportId: string) => {
    setSelectedReportId(reportId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedReportId(null);
  };

  const totalReports = historicalReports.length;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalReports);
  const currentReports = historicalReports.slice(startIndex, endIndex);
  const totalPages = Math.ceil(totalReports / rowsPerPage);
  return (
    <div className="bg-card rounded-lg border border-border p-6">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-medium text-muted-foreground">Report No.</TableHead>
              <TableHead className="font-medium text-muted-foreground">
                Upload Date
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-4 h-4 border-none p-0 ml-1 inline-flex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date_asc">Ascending</SelectItem>
                    <SelectItem value="date_desc">Descending</SelectItem>
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="font-medium text-muted-foreground">
                Product
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-4 h-4 border-none p-0 ml-1 inline-flex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="product_asc">A-Z</SelectItem>
                    <SelectItem value="product_desc">Z-A</SelectItem>
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="font-medium text-muted-foreground">Industry</TableHead>
              <TableHead className="font-medium text-muted-foreground">Client</TableHead>
              <TableHead className="font-medium text-muted-foreground">
                Status
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-4 h-4 border-none p-0 ml-1 inline-flex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="w-32"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Loading reports...
                </TableCell>
              </TableRow>
            ) : currentReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No completed reports found
                </TableCell>
              </TableRow>
            ) : (
              currentReports.map((report) => (
                <TableRow key={report.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">{generateReportNumber(report.id)}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(report.created_at)}</TableCell>
                  <TableCell>{report.product_name}</TableCell>
                  <TableCell className="text-muted-foreground">{report.industry}</TableCell>
                  <TableCell className="text-muted-foreground">{report.submitter_name || 'Unknown'}</TableCell>
                  <TableCell>
                    <Badge 
                      variant={report.status === 'rejected' ? 'destructive' : 'secondary'}
                      className={report.status === 'rejected' ? 'bg-red-100 text-red-800 hover:bg-red-100' : 'bg-green-100 text-green-800 hover:bg-green-100'}
                    >
                      {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="link" 
                      className="text-primary p-0 h-auto"
                      onClick={() => handleViewReport(report.id)}
                    >
                      View Report
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Pagination */}
      <div className="flex items-center justify-between mt-6">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Rows per page</span>
          <Select value={rowsPerPage.toString()} onValueChange={(value) => setRowsPerPage(Number(value))}>
            <SelectTrigger className="w-16 h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            {totalReports === 0 ? '0-0 of 0' : `${startIndex + 1}-${endIndex} of ${totalReports}`}
          </span>
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 p-0"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 p-0"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <ReportDetailModal
        reportId={selectedReportId}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
};