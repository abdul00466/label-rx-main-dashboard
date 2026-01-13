import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { SystemAnalytics } from '@/components/analytics/SystemAnalytics';
import { PerformanceAnalytics } from '@/components/analytics/PerformanceAnalytics';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSearchParams } from 'react-router-dom';

const Analytics: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('system');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'performance') {
      setActiveTab('performance');
    } else if (tabParam === 'system') {
      setActiveTab('system');
    }
  }, [searchParams]);

  return (
    <DashboardLayout userName={user?.name} title="System Analytics">
      <div className="w-full h-full flex flex-col overflow-y-auto">
        <div className="flex-1 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold text-foreground">Analytics Dashboard</h1>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="system">System Analytics</TabsTrigger>
              <TabsTrigger value="performance">Performance Analytics</TabsTrigger>
            </TabsList>
            
            <TabsContent value="system" className="space-y-6">
              <SystemAnalytics />
            </TabsContent>
            
            <TabsContent value="performance" className="space-y-6">
              <PerformanceAnalytics />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Analytics;