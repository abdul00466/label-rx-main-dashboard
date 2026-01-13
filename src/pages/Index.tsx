
import React, { useState, useEffect } from 'react';
import { LoginForm } from '@/components/LoginForm';
import { SignUpForm } from '@/components/SignUpForm';
import { SetNewPasswordForm } from '@/components/SetNewPasswordForm';
import { BackgroundGrid } from '@/components/BackgroundGrid';
import { Footer } from '@/components/Footer';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { getCurrentPlatform } from '@/utils/platform';
import { AccessDenied } from '@/components/shared/AccessDenied';

export default function Index() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  
  // Safely get auth context with error handling
  let authContext;
  try {
    authContext = useAuth();
  } catch (error) {
    console.error('Auth context error:', error);
    // If auth context fails, show a loading state
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  const { isAuthenticated, user, loading } = authContext;

  // Check for password reset flow on component mount
  useEffect(() => {
    const checkForPasswordReset = async () => {
      // Check URL parameters for recovery tokens
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      
      // Check for various possible reset parameters
      const isRecovery = urlParams.get('type') === 'recovery' || 
                        hashParams.get('type') === 'recovery' ||
                        urlParams.has('access_token') || 
                        hashParams.has('access_token');
      
      if (isRecovery) {
        setIsPasswordReset(true);
      }
    };

    checkForPasswordReset();
  }, []);

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If user is already authenticated, check for password recovery first
  if (isAuthenticated && user) {
    // Check for password recovery flow
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    const isRecovery = urlParams.get('type') === 'recovery' || 
                      hashParams.get('type') === 'recovery' ||
                      urlParams.has('access_token') || 
                      hashParams.has('access_token') ||
                      urlParams.has('token_hash') ||
                      hashParams.has('token_hash');
    
    if (isRecovery) {
      return <Navigate to="/account?openChangePassword=true" replace />;
    }
    
    // Platform-aware behavior on user portal only
    const platform = getCurrentPlatform();

    if (platform === 'user') {
      if (user.role === 'user') {
        return <Navigate to="/dashboard" replace />;
      }
      // Non-user roles on end-user portal: show access denied and do not redirect
      return <AccessDenied />;
    }

// If somehow rendered on other platforms, just render nothing here
return null;
  }

  const handleSwitchToSignUp = () => {
    setIsSignUp(true);
  };

  const handleSwitchToLogin = () => {
    setIsSignUp(false);
  };

  const handlePasswordResetComplete = () => {
    setIsPasswordReset(false);
    // Clear the URL hash
    window.history.replaceState(null, '', window.location.pathname);
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      <BackgroundGrid />
      
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
        {/* Logo */}
        <div className="mb-8 max-sm:mb-6">
          <Logo />
        </div>

        {/* Form Container */}
        <div className={`w-full flex justify-center ${isSignUp ? 'max-w-4xl mb-8' : 'max-w-md'}`}>
          {isPasswordReset ? (
            <SetNewPasswordForm onComplete={handlePasswordResetComplete} />
          ) : isSignUp ? (
            <SignUpForm onSwitchToLogin={handleSwitchToLogin} />
          ) : (
            <LoginForm 
              onSwitchToSignUp={handleSwitchToSignUp} 
            />
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
