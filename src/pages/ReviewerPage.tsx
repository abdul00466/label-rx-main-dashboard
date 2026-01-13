import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ReviewerDashboard } from '@/components/reviewer/ReviewerDashboard';
import { useAuth } from '@/contexts/AuthContext';

const ReviewerPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name} title="Reviewer">
      <div className="w-full h-full flex flex-col overflow-y-auto">
        <ReviewerDashboard />
      </div>
    </DashboardLayout>
  );
};

export default ReviewerPage;