import React, { useState, useEffect } from 'react';
import { FileText, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AssignedLabelsView } from './AssignedLabelsView';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const ReviewerDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    pendingReviews: 0,
    completedToday: 0,
    totalCompleted: 0,
    averageTimeMinutes: 0,
  });
  const [recentReviews, setRecentReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get pending reviews (assigned status)
      const { data: pendingData } = await supabase
        .from('products')
        .select('*')
        .eq('assigned_reviewer_id', user.id)
        .eq('status', 'assigned');

      // Get completed reviews (approved/rejected)
      const { data: completedData } = await supabase
        .from('products')
        .select('*')
        .eq('assigned_reviewer_id', user.id)
        .in('status', ['approved', 'rejected']);

      // Get today's completed reviews
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data: todayData } = await supabase
        .from('products')
        .select('*')
        .eq('assigned_reviewer_id', user.id)
        .in('status', ['approved', 'rejected'])
        .gte('updated_at', today.toISOString());

      // Get recent reviews (only completed ones - approved/rejected)
      const { data: recentProductsData } = await supabase
        .from('products')
        .select('*')
        .eq('assigned_reviewer_id', user.id)
        .in('status', ['approved', 'rejected'])
        .order('updated_at', { ascending: false })
        .limit(3);

      // Get profiles for the recent reviews
      let recentDataWithProfiles = [];
      if (recentProductsData && recentProductsData.length > 0) {
        const userIds = [...new Set(recentProductsData.map(product => product.user_id))];
        
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, name, email')
          .in('user_id', userIds);

        // Combine products with their submitter profiles
        recentDataWithProfiles = recentProductsData.map(product => ({
          ...product,
          profiles: profilesData?.find(profile => profile.user_id === product.user_id) || null
        }));
      }

      // Calculate average review time
      let averageTimeMinutes = 0;
      if (completedData && completedData.length > 0) {
        const reviewsWithTimes = completedData.filter(review => 
          review.assigned_at && review.updated_at
        );
        
        if (reviewsWithTimes.length > 0) {
          const totalMinutes = reviewsWithTimes.reduce((sum, review) => {
            const assignedTime = new Date(review.assigned_at);
            const completedTime = new Date(review.updated_at);
            const diffMs = completedTime.getTime() - assignedTime.getTime();
            const diffMinutes = Math.max(0, Math.floor(diffMs / (1000 * 60)));
            return sum + diffMinutes;
          }, 0);
          
          averageTimeMinutes = Math.round(totalMinutes / reviewsWithTimes.length);
        }
      }

      setStats({
        pendingReviews: pendingData?.length || 0,
        completedToday: todayData?.length || 0,
        totalCompleted: completedData?.length || 0,
        averageTimeMinutes,
      });

      setRecentReviews(recentDataWithProfiles || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'assigned':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'approved':
        return <Badge variant="default"><CheckCircle className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Less than an hour ago';
    if (diffInHours === 1) return '1 hour ago';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return '1 day ago';
    return `${diffInDays} days ago`;
  };

  const formatAverageTime = (minutes: number) => {
    if (minutes === 0) return 'No data';
    if (minutes < 60) return `${minutes}m`;
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (remainingMinutes === 0) return `${hours}h`;
    return `${hours}h ${remainingMinutes}m`;
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reviewer Dashboard</h1>
        <p className="text-muted-foreground">Label review queue and performance</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assignments" className="relative">
            My Assignments
            {stats.pendingReviews > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {stats.pendingReviews}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? '...' : stats.pendingReviews}</div>
                <p className="text-xs text-muted-foreground">Requires your attention</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? '...' : stats.completedToday}</div>
                <p className="text-xs text-muted-foreground">Great progress!</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Completed</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? '...' : stats.totalCompleted}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Review Time</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loading ? '...' : formatAverageTime(stats.averageTimeMinutes)}</div>
                <p className="text-xs text-muted-foreground">Per review</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Reviews */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Reviews</CardTitle>
              <CardDescription>Your latest review activity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading recent reviews...</div>
                ) : recentReviews.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No recent reviews</div>
                ) : (
                  recentReviews.map((review) => (
                    <div key={review.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground">{review.product_name}</h4>
                        <p className="text-sm text-muted-foreground">
                          Submitted by {review.profiles?.name || 'Unknown'} • {formatTimeAgo(review.updated_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {getStatusBadge(review.status)}
                        {review.status === 'assigned' && (
                          <Button size="sm" onClick={() => setActiveTab('assignments')}>Review Now</Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="assignments">
          <AssignedLabelsView />
        </TabsContent>
      </Tabs>
    </div>
  );
};