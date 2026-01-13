import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { ReviewerDashboard } from '@/components/reviewer/ReviewerDashboard';

const AdminReviewer: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name} title="Review Tasks">
      <div className="w-full h-full flex flex-col overflow-y-auto">
        <ReviewerDashboard />
      </div>
    </DashboardLayout>
  );
};

export default AdminReviewer;