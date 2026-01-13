import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Clock, Target, TrendingUp, Award, AlertCircle, CheckCircle, UserCheck, FileX } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PerformanceStats {
  averageReviewTime: string;
  completionRate: number;
  qualityScore: number;
  reviewerEfficiency: number;
  approvalRate: number;
  rejectionRate: number;
  reassignmentRate: number;
  backlogSize: number;
}

interface ReviewerPerformance {
  name: string;
  completed: number;
  avgTime: number;
  quality: number;
}

interface IndustryData {
  name: string;
  products: number;
  avgTime: number;
  approvalRate: number;
}

interface TimelineData {
  name: string;
  completed: number;
  pending: number;
  efficiency: number;
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];

export const PerformanceAnalytics: React.FC = () => {
  const [stats, setStats] = useState<PerformanceStats>({
    averageReviewTime: '0h',
    completionRate: 0,
    qualityScore: 0,
    reviewerEfficiency: 0,
    approvalRate: 0,
    rejectionRate: 0,
    reassignmentRate: 0,
    backlogSize: 0
  });
  const [reviewerData, setReviewerData] = useState<ReviewerPerformance[]>([]);
  const [industryData, setIndustryData] = useState<IndustryData[]>([]);
  const [timelineData, setTimelineData] = useState<TimelineData[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');

  useEffect(() => {
    loadPerformanceData();
  }, [timeRange]);

  const loadPerformanceData = async () => {
    try {
      setLoading(true);

      // Calculate date range
      const days = timeRange === '30d' ? 30 : timeRange === '7d' ? 7 : 1;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Fetch product and assignment data
      const [productsResponse, assignmentsResponse, profilesResponse] = await Promise.all([
        supabase.from('products').select('*'),
        supabase.from('label_assignments').select('*'),
        supabase.from('profiles').select('*').eq('role', 'reviewer')
      ]);

      const products = productsResponse.data || [];
      const assignments = assignmentsResponse.data || [];
      const reviewers = profilesResponse.data || [];

      // Calculate basic stats
      const completedProducts = products.filter(p => ['approved', 'rejected'].includes(p.status));
      const pendingProducts = products.filter(p => ['waiting-review', 'assigned'].includes(p.status));
      const approvedProducts = products.filter(p => p.status === 'approved');
      const rejectedProducts = products.filter(p => p.status === 'rejected');

      const completionRate = products.length > 0 ? (completedProducts.length / products.length) * 100 : 0;
      const approvalRate = completedProducts.length > 0 ? (approvedProducts.length / completedProducts.length) * 100 : 0;
      const rejectionRate = completedProducts.length > 0 ? (rejectedProducts.length / completedProducts.length) * 100 : 0;

      // Calculate average review time from real data
      const assignedProductsWithTime = products.filter(p => 
        p.assigned_at && p.updated_at && ['approved', 'rejected'].includes(p.status)
      );

      let averageReviewTime = '0h';
      if (assignedProductsWithTime.length > 0) {
        const avgMs = assignedProductsWithTime.reduce((sum, product) => {
          const assignedTime = new Date(product.assigned_at!).getTime();
          const completedTime = new Date(product.updated_at).getTime();
          return sum + (completedTime - assignedTime);
        }, 0) / assignedProductsWithTime.length;
        
        const avgHours = Math.round(avgMs / (1000 * 60 * 60));
        averageReviewTime = `${avgHours}h`;
      }

      // Calculate quality score based on approval rate
      const qualityScore = Math.round(approvalRate);

      // Calculate reviewer efficiency based on completion times
      const recentlyCompletedAssignments = assignments.filter(a => 
        a.completed_at && new Date(a.completed_at) >= startDate
      );
      const reviewerEfficiency = recentlyCompletedAssignments.length > 0 ? 
        Math.min(100, Math.round((recentlyCompletedAssignments.length / assignments.length) * 100 * 1.5)) : 0;

      // Calculate reassignment rate
      const reassignedProducts = products.filter(p => p.assigned_by !== null && p.assigned_reviewer_id !== null);
      const reassignmentRate = products.length > 0 ? Math.round((reassignedProducts.length / products.length) * 100) : 0;

      setStats({
        averageReviewTime,
        completionRate: Math.round(completionRate),
        qualityScore,
        reviewerEfficiency,
        approvalRate: Math.round(approvalRate),
        rejectionRate: Math.round(rejectionRate),
        reassignmentRate,
        backlogSize: pendingProducts.length
      });

      // Calculate real reviewer performance data
      const reviewerPerformance: ReviewerPerformance[] = await Promise.all(
        reviewers.map(async (reviewer) => {
          const reviewerProducts = products.filter(p => p.assigned_reviewer_id === reviewer.user_id);
          const completedByReviewer = reviewerProducts.filter(p => ['approved', 'rejected'].includes(p.status));
          
          let avgTime = 0;
          if (completedByReviewer.length > 0) {
            const avgMs = completedByReviewer.reduce((sum, product) => {
              if (product.assigned_at && product.updated_at) {
                const assignedTime = new Date(product.assigned_at).getTime();
                const completedTime = new Date(product.updated_at).getTime();
                return sum + (completedTime - assignedTime);
              }
              return sum;
            }, 0) / completedByReviewer.length;
            avgTime = Math.round(avgMs / (1000 * 60 * 60));
          }

          const approvedByReviewer = completedByReviewer.filter(p => p.status === 'approved').length;
          const quality = completedByReviewer.length > 0 ? 
            Math.round((approvedByReviewer / completedByReviewer.length) * 100) : 0;

          return {
            name: reviewer.name,
            completed: completedByReviewer.length,
            avgTime,
            quality
          };
        })
      );
      setReviewerData(reviewerPerformance);

      // Calculate real industry data
      const industryGroups = products.reduce((acc, product) => {
        if (!acc[product.industry]) {
          acc[product.industry] = [];
        }
        acc[product.industry].push(product);
        return acc;
      }, {} as Record<string, typeof products>);

      const industryPerformance: IndustryData[] = Object.entries(industryGroups).map(([industry, industryProducts]) => {
        const completedIndustryProducts = industryProducts.filter(p => 
          p.assigned_at && p.updated_at && ['approved', 'rejected'].includes(p.status)
        );

        let avgTime = 0;
        if (completedIndustryProducts.length > 0) {
          const avgMs = completedIndustryProducts.reduce((sum, product) => {
            const assignedTime = new Date(product.assigned_at!).getTime();
            const completedTime = new Date(product.updated_at).getTime();
            return sum + (completedTime - assignedTime);
          }, 0) / completedIndustryProducts.length;
          avgTime = Math.round(avgMs / (1000 * 60 * 60));
        }

        const approvedIndustryProducts = completedIndustryProducts.filter(p => p.status === 'approved');
        const approvalRate = completedIndustryProducts.length > 0 ? 
          Math.round((approvedIndustryProducts.length / completedIndustryProducts.length) * 100) : 0;

        return {
          name: industry,
          products: industryProducts.length,
          avgTime,
          approvalRate
        };
      });
      setIndustryData(industryPerformance);

      // Generate real timeline data
      const timeline: TimelineData[] = [];
      
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        const dayCompleted = products.filter(p => 
          p.updated_at && 
          new Date(p.updated_at) >= dayStart && 
          new Date(p.updated_at) <= dayEnd &&
          ['approved', 'rejected'].includes(p.status)
        ).length;

        const dayPending = products.filter(p => 
          p.created_at && 
          new Date(p.created_at) >= dayStart && 
          new Date(p.created_at) <= dayEnd &&
          ['waiting-review', 'assigned'].includes(p.status)
        ).length;

        const efficiency = dayCompleted + dayPending > 0 ? 
          Math.round((dayCompleted / (dayCompleted + dayPending)) * 100) : 0;

        timeline.push({
          name: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          completed: dayCompleted,
          pending: dayPending,
          efficiency
        });
      }
      setTimelineData(timeline);

    } catch (error) {
      console.error('Error loading performance data:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, trend, color = 'primary' }: { 
    title: string; 
    value: string | number; 
    icon: React.ElementType; 
    trend?: string;
    color?: string;
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-4 w-4 text-${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        {trend && (
          <p className="text-xs text-muted-foreground">
            <span className="text-primary">↗ {trend}</span> from last period
          </p>
        )}
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-muted rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-foreground">Performance Metrics</h2>
        <div className="flex gap-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1d">Today</SelectItem>
              <SelectItem value="7d">7 Days</SelectItem>
              <SelectItem value="30d">30 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={loadPerformanceData}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Review Process KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Avg Review Time"
          value={stats.averageReviewTime}
          icon={Clock}
          trend="-15%"
        />
        <StatCard
          title="Completion Rate"
          value={`${stats.completionRate}%`}
          icon={Target}
          trend="+8%"
        />
        <StatCard
          title="Quality Score"
          value={`${stats.qualityScore}%`}
          icon={Award}
          trend="+3%"
        />
        <StatCard
          title="Reviewer Efficiency"
          value={`${stats.reviewerEfficiency}%`}
          icon={TrendingUp}
          trend="+12%"
        />
      </div>

      {/* Quality & Outcome KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Approval Rate"
          value={`${stats.approvalRate}%`}
          icon={CheckCircle}
          color="primary"
        />
        <StatCard
          title="Rejection Rate"
          value={`${stats.rejectionRate}%`}
          icon={FileX}
          color="destructive"
        />
        <StatCard
          title="Reassignment Rate"
          value={`${stats.reassignmentRate}%`}
          icon={AlertCircle}
          color="secondary"
        />
        <StatCard
          title="Current Backlog"
          value={stats.backlogSize}
          icon={UserCheck}
        />
      </div>

      {/* Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reviewer Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Reviewer Performance (Reviews Completed vs Quality Score)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={reviewerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  stroke="hsl(var(--muted-foreground))"
                  label={{ value: 'Reviewer Name', position: 'insideBottom', offset: -5 }}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  label={{ value: 'Count / Percentage', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                  formatter={(value: number, name: string) => [
                    name === 'completed' ? `${value} reviews` : `${value}%`,
                    name === 'completed' ? 'Reviews Completed' : 'Quality Score'
                  ]}
                />
                <Bar dataKey="completed" fill="hsl(var(--primary))" name="Reviews Completed" />
                <Bar dataKey="quality" fill="hsl(var(--secondary))" name="Quality Score %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Industry Performance */}
        <Card>
          <CardHeader>
            <CardTitle>Industry Distribution by Product Count</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={industryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="products"
                >
                  {industryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                  formatter={(value: number, name: string) => [
                    `${value} products`,
                    'Products in Industry'
                  ]}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Timeline Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Review Timeline Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))"
                label={{ value: 'Date', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                label={{ value: 'Count / Efficiency %', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px'
                }}
                formatter={(value: number, name: string) => [
                  name === 'efficiency' ? `${value}%` : `${value} reviews`,
                  name === 'completed' ? 'Completed Reviews' : name === 'pending' ? 'Pending Reviews' : 'Efficiency %'
                ]}
              />
              <Line 
                type="monotone" 
                dataKey="completed" 
                stroke="hsl(var(--primary))" 
                strokeWidth={2}
                name="Completed Reviews"
              />
              <Line 
                type="monotone" 
                dataKey="pending" 
                stroke="hsl(var(--secondary))" 
                strokeWidth={2}
                name="Pending Reviews"
              />
              <Line 
                type="monotone" 
                dataKey="efficiency" 
                stroke="hsl(var(--accent))" 
                strokeWidth={2}
                name="Efficiency %"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Detailed Industry Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Industry Performance Details (Avg Time vs Approval Rate)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={industryData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))"
                label={{ value: 'Industry', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                label={{ value: 'Hours / Percentage', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--card))', 
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px'
                }}
                formatter={(value: number, name: string) => [
                  name === 'avgTime' ? `${value}h` : `${value}%`,
                  name === 'avgTime' ? 'Average Review Time' : 'Approval Rate'
                ]}
              />
              <Bar dataKey="avgTime" fill="hsl(var(--primary))" name="Avg Review Time (h)" />
              <Bar dataKey="approvalRate" fill="hsl(var(--secondary))" name="Approval Rate %" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};