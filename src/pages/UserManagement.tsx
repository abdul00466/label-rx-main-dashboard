import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { UserManagementView } from '@/components/admin/UserManagementView';
import { useAuth } from '@/contexts/AuthContext';

const UserManagement: React.FC = () => {
  const { user } = useAuth();

  return (
    <DashboardLayout userName={user?.name} title="User Management">
      <div className="w-full h-full flex flex-col overflow-y-auto">
        <UserManagementView />
      </div>
    </DashboardLayout>
  );
};

export default UserManagement;