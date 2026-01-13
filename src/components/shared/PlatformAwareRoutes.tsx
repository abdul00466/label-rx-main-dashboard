
import React from 'react';
import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";
import { getCurrentPlatform } from "@/utils/platform";

// Pages
import Index from "@/pages/Index";
import AdminLogin from "@/pages/AdminLogin";
import ReviewerLogin from "@/pages/ReviewerLogin";
import Dashboard from "@/pages/Dashboard";
import AdminPage from "@/pages/AdminPage";
import UserManagement from "@/pages/UserManagement";
import Analytics from "@/pages/Analytics";
import AdminReviewer from "@/pages/AdminReviewer";
import AdminReviewerHistory from "@/pages/AdminReviewerHistory";
import ReviewerPage from "@/pages/ReviewerPage";
import ReportReview from "@/pages/ReportReview";
import ReportHistory from "@/pages/ReportHistory";
import History from "@/pages/History";
import Notification from "@/pages/Notification";
import Account from "@/pages/Account";
import Plan from "@/pages/Plan";
import GenAIConfig from "@/pages/GenAIConfig";
import NotFound from "@/pages/NotFound";

const UserPlatformRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    
    {/* User routes */}
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute allowedRoles={['user']}>
          <Dashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/history"
      element={
        <ProtectedRoute allowedRoles={['user']}>
          <History />
        </ProtectedRoute>
      }
    />
    
    {/* Shared routes */}
    <Route
      path="/notification"
      element={
        <ProtectedRoute allowedRoles={['user']}>
          <Notification />
        </ProtectedRoute>
      }
    />
    <Route
      path="/account"
      element={
        <ProtectedRoute allowedRoles={['user']}>
          <Account />
        </ProtectedRoute>
      }
    />
    <Route
      path="/plan"
      element={
        <ProtectedRoute allowedRoles={['user']}>
          <Plan />
        </ProtectedRoute>
      }
    />
    
    {/* Catch all */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const AdminPlatformRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/rxadmin" element={<AdminLogin />} />
    
    {/* Admin-only routes (match sidebar links) */}
    <Route
      path="/admin"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/users"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <UserManagement />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/analytics"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Analytics />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/gen-ai-config"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <GenAIConfig />
        </ProtectedRoute>
      }
    />
    
    {/* Reviewer functionality for admins (match sidebar) */}
    <Route
      path="/admin/reviewer"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminReviewer />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/reviewer-history"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminReviewerHistory />
        </ProtectedRoute>
      }
    />
    
    {/* Shared routes accessible to admins */}
    <Route
      path="/notification"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Notification />
        </ProtectedRoute>
      }
    />
    {/* Add admin-scoped notifications route to match sidebar/path */}
    <Route
      path="/admin/notification"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Notification />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/account"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Account />
        </ProtectedRoute>
      }
    />
    <Route
      path="/account"
      element={
        <ProtectedRoute allowedRoles={['admin']}>
          <Account />
        </ProtectedRoute>
      }
    />
    
    
    {/* Catch all */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const ReviewerPlatformRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/rxreviewer" element={<ReviewerLogin />} />
    
    {/* Reviewer routes */}
    <Route
      path="/reviewer"
      element={
        <ProtectedRoute allowedRoles={['reviewer']}>
          <ReviewerPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/report-review"
      element={
        <ProtectedRoute allowedRoles={['reviewer']}>
          <ReportReview />
        </ProtectedRoute>
      }
    />
    <Route
      path="/report-history"
      element={
        <ProtectedRoute allowedRoles={['reviewer']}>
          <ReportHistory />
        </ProtectedRoute>
      }
    />
    
    {/* Shared routes accessible to reviewers */}
    <Route
      path="/reviewer/notification"
      element={
        <ProtectedRoute allowedRoles={['reviewer']}>
          <Notification />
        </ProtectedRoute>
      }
    />
    <Route
      path="/reviewer/account"
      element={
        <ProtectedRoute allowedRoles={['reviewer']}>
          <Account />
        </ProtectedRoute>
      }
    />
    
    {/* Redirect dashboard to reviewer */}
    <Route path="/dashboard" element={<Navigate to="/reviewer" replace />} />
    
    {/* Catch all */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export const PlatformAwareRoutes: React.FC = () => {
  const platform = getCurrentPlatform();
  
  switch (platform) {
    case 'user':
      return <UserPlatformRoutes />;
    case 'admin':
      return <AdminPlatformRoutes />;
    case 'reviewer':
      return <ReviewerPlatformRoutes />;
    default:
      return <UserPlatformRoutes />;
  }
};
