import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { useAuth } from '@/contexts/AuthContext';

const AdminPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name} title="Admin">
      <div className="w-full h-full flex flex-col overflow-y-auto">
        <AdminDashboard />
      </div>
    </DashboardLayout>
  );
};

export default AdminPage;