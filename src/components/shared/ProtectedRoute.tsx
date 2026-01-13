
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types/user';
import { Navigate } from 'react-router-dom';
import { getCurrentPlatform } from '@/utils/platform';
import { AccessDenied } from './AccessDenied';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requireAuth?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requireAuth = true,
}) => {
  const { user, isAuthenticated, loading } = useAuth();

  // Show loading state only if we haven't checked auth yet
  if (loading) {
    return null; // Return null instead of spinner to prevent flash
  }

  // If authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated) {
    const platform = getCurrentPlatform();
    const loginPath = platform === 'admin' ? '/rxadmin' : platform === 'reviewer' ? '/rxreviewer' : '/';
    return <Navigate to={loginPath} replace />;
  }

  // Platform-aware role validation
  const platform = getCurrentPlatform();
  
  // Check if user is on the wrong platform
  if (user) {
    if (platform === 'user' && (user.role === 'admin' || user.role === 'reviewer')) {
      return <AccessDenied />;
    }
    
    if (platform === 'admin' && user.role !== 'admin') {
      return <AccessDenied />;
    }
    
    if (platform === 'reviewer' && user.role !== 'reviewer') {
      return <AccessDenied />;
    }
  }

// If specific roles are required but user doesn't have the right role
if (allowedRoles && user && !allowedRoles.includes(user.role)) {
  return <AccessDenied />;
}

  return <>{children}</>;
};
