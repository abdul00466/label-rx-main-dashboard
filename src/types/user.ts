export type UserRole = 'admin' | 'reviewer' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface UserPermissions {
  canManageUsers: boolean;
  canReviewLabels: boolean;
  canUploadLabels: boolean;
  canViewAllProducts: boolean;
  canAssignReviewers: boolean;
  canAccessSystemAnalytics: boolean;
}

export const getUserPermissions = (role: UserRole): UserPermissions => {
  switch (role) {
    case 'admin':
      return {
        canManageUsers: true,
        canReviewLabels: true,
        canUploadLabels: true,
        canViewAllProducts: true,
        canAssignReviewers: true,
        canAccessSystemAnalytics: true,
      };
    case 'reviewer':
      return {
        canManageUsers: false,
        canReviewLabels: true,
        canUploadLabels: false,
        canViewAllProducts: true,
        canAssignReviewers: false,
        canAccessSystemAnalytics: false,
      };
    case 'user':
      return {
        canManageUsers: false,
        canReviewLabels: false,
        canUploadLabels: true,
        canViewAllProducts: false,
        canAssignReviewers: false,
        canAccessSystemAnalytics: false,
      };
    default:
      return {
        canManageUsers: false,
        canReviewLabels: false,
        canUploadLabels: false,
        canViewAllProducts: false,
        canAssignReviewers: false,
        canAccessSystemAnalytics: false,
      };
  }
};