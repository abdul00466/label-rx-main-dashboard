
import React, { ReactNode } from 'react';
import { Header } from './Header';
import { RoleBasedSidebar } from '@/components/shared/RoleBasedSidebar';

interface DashboardLayoutProps {
  children: ReactNode;
  userName?: string;
  title?: string;
  activeMenuItem?: string;
  onMenuItemClick?: (item: string) => void;
  onLogout?: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  userName,
  title,
  activeMenuItem,
  onMenuItemClick,
  onLogout,
}) => {
  return (
    <div className="w-screen h-screen relative overflow-hidden bg-background">
      <Header userName={userName} title={title} />
      <RoleBasedSidebar 
        activeItem={activeMenuItem}
        onItemClick={onMenuItemClick}
        onLogout={onLogout}
      />
      <div className="ml-[233px] mt-[70px] h-[calc(100vh-70px)] max-md:ml-[200px] max-sm:ml-0 flex">
        {children}
      </div>
    </div>
  );
};
