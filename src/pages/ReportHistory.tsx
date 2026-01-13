import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ReportHistoryTable } from '@/components/reviewer/ReportHistoryTable';
import { useAuth } from '@/contexts/AuthContext';

const ReportHistory: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name}>
      <div className="w-full h-full flex flex-col overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Report History</h1>
          <p className="text-muted-foreground">
            This is your list of label compliance reports that have been approved.
          </p>
        </div>
        <ReportHistoryTable />
      </div>
    </DashboardLayout>
  );
};

export default ReportHistory;