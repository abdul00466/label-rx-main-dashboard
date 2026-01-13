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

interface Report {
  id: string;
  product_name: string;
  industry: string;
  created_at: string;
  assigned_at: string;
  submitter_name?: string;
  submitter_email?: string;
}

export const ReportReviewTable: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [sortBy, setSortBy] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadPendingReports();
    }
  }, [user, currentPage, rowsPerPage, sortBy, filterPriority]);

  const loadPendingReports = async () => {
    if (!user) return;

    try {
      setLoading(true);

      let query = supabase
        .from('products')
        .select(`
          *,
          profiles!products_user_id_fkey(name, email)
        `)
        .eq('assigned_reviewer_id', user.id)
        .eq('status', 'assigned'); // Only pending reviews

      // Apply sorting
      if (sortBy === 'date_asc') {
        query = query.order('created_at', { ascending: true });
      } else if (sortBy === 'date_desc') {
        query = query.order('created_at', { ascending: false });
      } else if (sortBy === 'product_asc') {
        query = query.order('product_name', { ascending: true });
      } else if (sortBy === 'product_desc') {
        query = query.order('product_name', { ascending: false });
      } else {
        query = query.order('assigned_at', { ascending: false });
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading pending reports:', error);
        return;
      }

      const transformedData: Report[] = (data || []).map(item => ({
        id: item.id,
        product_name: item.product_name,
        industry: item.industry,
        created_at: item.created_at,
        assigned_at: item.assigned_at,
        submitter_name: (item as any).profiles?.name,
        submitter_email: (item as any).profiles?.email,
      }));

      setReports(transformedData);
    } catch (error) {
      console.error('Error loading pending reports:', error);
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

  const getPriority = (assignedAt: string) => {
    const assigned = new Date(assignedAt);
    const now = new Date();
    const hoursAgo = (now.getTime() - assigned.getTime()) / (1000 * 60 * 60);
    
    // Consider urgent if assigned more than 24 hours ago
    return hoursAgo > 24 ? 'Urgent' : 'Normal';
  };

  const totalReports = reports.length;
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalReports);
  
  // Apply priority filter before pagination
  const filteredReports = filterPriority === 'all' 
    ? reports 
    : reports.filter(report => {
        const priority = getPriority(report.assigned_at).toLowerCase();
        return priority === filterPriority;
      });
  
  const currentReports = filteredReports.slice(startIndex, endIndex);
  const totalFilteredReports = filteredReports.length;
  const totalPages = Math.ceil(totalFilteredReports / rowsPerPage);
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
                Priority
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-4 h-4 border-none p-0 ml-1 inline-flex">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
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
                  Loading pending reports...
                </TableCell>
              </TableRow>
            ) : currentReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No pending reports found
                </TableCell>
              </TableRow>
            ) : (
              currentReports.map((report) => {
                const priority = getPriority(report.assigned_at);
                return (
                  <TableRow key={report.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{generateReportNumber(report.id)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(report.created_at)}</TableCell>
                    <TableCell>{report.product_name}</TableCell>
                    <TableCell className="text-muted-foreground">{report.industry}</TableCell>
                    <TableCell className="text-muted-foreground">{report.submitter_name || 'Unknown'}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={priority === 'Urgent' ? 'destructive' : 'secondary'}
                        className={priority === 'Urgent' ? 'bg-red-100 text-red-800 hover:bg-red-100' : 'bg-green-100 text-green-800 hover:bg-green-100'}
                      >
                        {priority}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="link" className="text-primary p-0 h-auto">
                        View Report
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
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
            {totalFilteredReports === 0 ? '0-0 of 0' : `${startIndex + 1}-${endIndex} of ${totalFilteredReports}`}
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
    </div>
  );
};