
import { 
  LayoutDashboard, 
  History, 
  Bell, 
  User, 
  Settings, 
  Users, 
  FileText, 
  BarChart3, 
  Brain, 
  ClipboardCheck 
} from 'lucide-react';
import { NotificationBadge } from '@/components/NotificationBadge';
import { getCurrentPlatform } from '@/utils/platform';

export interface NavigationItem {
  id: string;
  label: string;
  path: string;
  icon: React.ElementType;
}

export const getNavigationItems = (role: string): NavigationItem[] => {
  const platform = getCurrentPlatform();
  
  if (platform === 'user') {
    // User platform - only show user-relevant items
    if (role === 'user') {
      return [
        { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        { id: 'history', label: 'History', path: '/history', icon: History },
        { id: 'notification', label: 'Notifications', path: '/notification', icon: NotificationBadge },
        { id: 'account', label: 'Account', path: '/account', icon: User },
        { id: 'plan', label: 'Plan', path: '/plan', icon: Settings },
      ];
    }
    return [];
  } else {
    // Admin platform - show admin and reviewer items
    const adminBaseItems: NavigationItem[] = [
      // Use admin-scoped notification path to avoid unintended redirects
      { id: 'notification', label: 'Notifications', path: '/admin/notification', icon: NotificationBadge },
      { id: 'account', label: 'Account', path: '/admin/account', icon: User },
    ];

    const reviewerBaseItems: NavigationItem[] = [
      { id: 'notification', label: 'Notifications', path: '/reviewer/notification', icon: NotificationBadge },
      { id: 'account', label: 'Account', path: '/reviewer/account', icon: User },
    ];

    switch (role) {
      case 'admin':
        return [
          { id: 'admin', label: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard },
          { id: 'users', label: 'User Management', path: '/admin/users', icon: Users },
          { id: 'reviewer-tasks', label: 'Review Tasks', path: '/admin/reviewer', icon: ClipboardCheck },
          { id: 'reviewer-history', label: 'Review History', path: '/admin/reviewer-history', icon: History },
          { id: 'gen-ai-config', label: 'Gen AI Configuration', path: '/admin/gen-ai-config', icon: Brain },
          { id: 'analytics', label: 'System Analytics', path: '/admin/analytics', icon: BarChart3 },
          ...adminBaseItems,
        ];
      case 'reviewer':
        return [
          { id: 'reviewer', label: 'Reviewer Dashboard', path: '/reviewer', icon: LayoutDashboard },
          { id: 'report-history', label: 'Report History', path: '/report-history', icon: History },
          ...reviewerBaseItems,
        ];
      default:
        return reviewerBaseItems;
    }
  }
};
