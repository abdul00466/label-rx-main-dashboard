import React from 'react';
import { LogOut } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getNavigationItems } from '@/utils/navigation';
import { getCurrentPlatform } from '@/utils/platform';

interface RoleBasedSidebarProps {
  activeItem?: string;
  onItemClick?: (item: string) => void;
  onLogout?: () => void;
}


export const RoleBasedSidebar: React.FC<RoleBasedSidebarProps> = ({ 
  activeItem, 
  onItemClick,
  onLogout 
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const navigationItems = getNavigationItems(user?.role || 'user');

  // Determine active item based on current path
  const getCurrentActiveItem = () => {
    const currentPath = location.pathname;
    const foundItem = navigationItems.find(item => item.path === currentPath);
    return foundItem ? foundItem.id : activeItem || 'dashboard';
  };

  const currentActive = getCurrentActiveItem();

  const handleItemClick = (itemId: string, path: string) => {
    onItemClick?.(itemId);
    navigate(path);
  };

  const handleLogout = async () => {
    try {
      await logout();
      onLogout?.();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <aside className="flex w-[233px] h-[calc(100vh-70px)] flex-col justify-between items-start shrink-0 fixed box-border bg-card border-r border-border left-0 top-[70px] max-md:w-[200px] max-sm:-translate-x-full max-sm:transition-transform max-sm:duration-[0.3s] max-sm:ease-[ease] max-sm:z-[1000]">
      <nav className="flex flex-col items-start self-stretch p-5 pt-5" role="navigation" aria-label="Main navigation">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id, item.path)}
              className={`${
                currentActive === item.id
                  ? 'text-primary font-medium bg-primary/10 border-l-2 border-l-primary'
                  : 'text-muted-foreground font-normal hover:text-foreground hover:bg-accent/50'
              } text-base flex-[1_0_0] gap-2.5 self-stretch cursor-pointer p-5 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-md mx-1 flex items-center relative`}
              aria-current={currentActive === item.id ? 'page' : undefined}
            >
              <Icon size={18} className="mr-2 flex-shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="flex items-center gap-2.5 self-stretch p-5 pb-8">
        <button
          onClick={handleLogout}
          className="text-destructive text-xs font-medium leading-[22.2px] capitalize flex items-center gap-2 cursor-pointer px-3 py-2 transition-all duration-200 hover:text-destructive/80 hover:bg-destructive/5 focus:outline-none focus:ring-2 focus:ring-destructive/20 rounded-md w-full"
          aria-label="Log out of your account"
        >
          <LogOut size={16} className="flex-shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
};