import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { ReportHistoryTable } from '@/components/reviewer/ReportHistoryTable';

const AdminReviewerHistory: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name} title="Review History">
      <div className="w-full h-full flex flex-col overflow-y-auto">
        <div className="flex-1 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Review History</h1>
              <p className="text-muted-foreground">Track your review activity and decisions</p>
            </div>
          </div>
          <ReportHistoryTable />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminReviewerHistory;