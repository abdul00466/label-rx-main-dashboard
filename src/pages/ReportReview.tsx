import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ReportReviewTable } from '@/components/reviewer/ReportReviewTable';
import { useAuth } from '@/contexts/AuthContext';

const ReportReview: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name}>
      <div className="w-full h-full flex flex-col overflow-y-auto p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-2">Report Review</h1>
          <p className="text-muted-foreground">
            This is your list of label compliance reports that have been analyzed by the AI and are awaiting your review.
          </p>
        </div>
        <ReportReviewTable />
      </div>
    </DashboardLayout>
  );
};

export default ReportReview;