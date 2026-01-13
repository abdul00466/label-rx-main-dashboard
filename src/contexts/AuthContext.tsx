
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole, getUserPermissions, UserPermissions } from '@/types/user';
import { supabase } from '@/integrations/supabase/client';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { getCurrentPlatform, isStaging } from '@/utils/platform';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, requiredRole?: UserRole, provider?: 'google' | 'facebook', turnstileToken?: string) => Promise<void>;
  signup: (email: string, password: string, name: string, role: UserRole, phone?: string, turnstileToken?: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  permissions: UserPermissions;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Helper function to convert Supabase user to our User type
    const convertSupabaseUser = async (supabaseUser: SupabaseUser): Promise<User> => {
      // Fetch role, name, and active status from profiles table
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, name, active')
        .eq('user_id', supabaseUser.id)
        .single();
      
      // Check if user account is disabled
      if (profile && profile.active === false) {
        await supabase.auth.signOut();
        throw new Error('Your account has been disabled. Please contact support.');
      }
      
      return {
        id: supabaseUser.id,
        email: supabaseUser.email || '',
        name: profile?.name || supabaseUser.user_metadata?.name || supabaseUser.email?.split('@')[0] || '',
        role: (profile?.role as UserRole) || 'user',
        createdAt: supabaseUser.created_at,
      };
    };

    // Check for existing session first
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      
      if (session?.user) {
        const appUser = await convertSupabaseUser(session.user);
        setUser(appUser);
        
        // Check if we're on login pages with recovery tokens or without auto-redirect
        if (window.location.pathname === '/' || window.location.pathname === '/rxadmin' || window.location.pathname === '/rxreviewer') {
          const urlParams = new URLSearchParams(window.location.search);
          const hashParams = new URLSearchParams(window.location.hash.substring(1));
          const isRecovery = urlParams.get('type') === 'recovery' || 
                            hashParams.get('type') === 'recovery' ||
                            urlParams.has('access_token') || 
                            hashParams.has('access_token');
          
          if (isRecovery) {
            setTimeout(() => {
              window.location.href = '/account?openChangePassword=true';
            }, 100);
            return; // Exit early to prevent role-based redirect
          } else {
            // Normal login - redirect based on role only if not recovery
            const role = appUser.role;
            setTimeout(() => {
              const platform = getCurrentPlatform();
              
              // Platform-specific redirection logic
              if (platform === 'user') {
                // User platform - only allow users
                if (role === 'user') {
                  window.location.href = '/dashboard';
                }
                // Non-user roles stay on login page for proper access denial
               } else if (platform === 'reviewer') {
                 // Reviewer platform - only redirect reviewers; non-reviewers remain on login page to see error  
                 if (role === 'reviewer') {
                   window.location.href = '/reviewer';
                 }
               } else {
                // Admin platform - only redirect admins; non-admins remain on login page to see error
                if (role === 'admin') {
                  window.location.href = '/admin';
                }
              }
            }, 100);
          }
        }
      } else {
        setUser(null);
      }
      
      // Set loading to false immediately after initial check
      setLoading(false);
    });

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        
        if (session?.user) {
          // Convert user asynchronously and update state
          convertSupabaseUser(session.user).then(appUser => {
            setUser(appUser);
            
            // Check for password recovery on any sign in event
            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
              const urlParams = new URLSearchParams(window.location.search);
              const hashParams = new URLSearchParams(window.location.hash.substring(1));
              const isRecovery = urlParams.get('type') === 'recovery' || 
                                hashParams.get('type') === 'recovery' ||
                                urlParams.has('access_token') || 
                                hashParams.has('access_token') ||
                                urlParams.has('token_hash') ||
                                hashParams.has('token_hash');
              
              // Check for password recovery first before role-based redirects
              if (window.location.pathname === '/' || window.location.pathname === '/rxadmin' || window.location.pathname === '/rxreviewer') {
                if (isRecovery) {
                  // For password recovery, go to account page with change password intent
                  setTimeout(() => {
                    window.location.href = '/account?openChangePassword=true';
                  }, 50);
                } else if (event === 'SIGNED_IN') {
                  // Normal login - redirect based on role only for new sign ins
                  const role = appUser.role;
                  setTimeout(() => {
                    const platform = getCurrentPlatform();
                    
                    if (platform === 'user') {
                      // User platform - only allow users
                      if (role === 'user') {
                        window.location.href = '/dashboard';
                      }
                      // Non-user roles stay on login page for proper access denial
                    } else if (platform === 'reviewer') {
                      // Reviewer platform - only redirect reviewers; non-reviewers remain on login page to see error
                      if (role === 'reviewer') {
                        window.location.href = '/reviewer';
                      }
                    } else {
                      // Admin platform - only redirect admins; non-admins remain on login page to see error
                      if (role === 'admin') {
                        window.location.href = '/admin';
                      }
                    }
                  }, 50);
                }
              }
            }
          }).catch(error => {
            console.error('Error converting user:', error);
            setUser(null);
          });
        } else {
          setUser(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string, requiredRole?: UserRole, provider?: 'google' | 'facebook', turnstileToken?: string): Promise<void> => {
    // Get current platform to validate login attempt
    const currentPlatform = getCurrentPlatform();
    
    // Verify captcha if token is provided and not in staging
    if (turnstileToken && !isStaging()) {
      const { data, error } = await supabase.functions.invoke('verify-turnstile', {
        body: { token: turnstileToken }
      });
      
      if (error || !data?.success) {
        throw new Error('Captcha verification failed. Please try again.');
      }
    }
    
    if (provider) {
      // Social login
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo: `${window.location.origin}/`,
        }
      });
      if (error) throw error;
    } else {
      // Email/password login
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      
      // Always validate user role against current platform
      if (data.user) {
        // Check role and active status from profiles table
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role, active')
          .eq('user_id', data.user.id)
          .single();
        
        if (profileError) {
          console.error('Error fetching user profile:', profileError);
          await supabase.auth.signOut();
          throw new Error('Unable to verify user privileges.');
        }
        
        // Check if user account is disabled
        if (profile && profile.active === false) {
          await supabase.auth.signOut();
          throw new Error('Your account has been disabled. Please contact support.');
        }
        
        const userRole = profile?.role as UserRole || 'user';
        
        // Platform-based role validation - users can only login through correct portal
        if (currentPlatform === 'user' && userRole !== 'user') {
          await supabase.auth.signOut();
          throw new Error(`Access denied. ${userRole} accounts must login through the dedicated ${userRole} portal.`);
        }
        
        if (currentPlatform === 'reviewer' && userRole !== 'reviewer') {
          await supabase.auth.signOut();
          throw new Error(`Access denied. Only reviewer accounts can login through this portal.`);
        }
        
        if (currentPlatform === 'admin' && userRole !== 'admin') {
          await supabase.auth.signOut();
          throw new Error(`Access denied. Only admin accounts can login through this portal.`);
        }
        
        // If a specific role is required (additional validation), check it
        if (requiredRole && userRole !== requiredRole) {
          await supabase.auth.signOut();
          throw new Error(`Access denied. This account does not have ${requiredRole} privileges.`);
        }
      }
    }
  };

  const signup = async (email: string, password: string, name: string, role: UserRole, phone?: string, turnstileToken?: string): Promise<void> => {
    // Verify captcha if token is provided and not in staging
    if (turnstileToken && !isStaging()) {
      const { data, error } = await supabase.functions.invoke('verify-turnstile', {
        body: { token: turnstileToken }
      });
      
      if (error || !data?.success) {
        throw new Error('Captcha verification failed. Please try again.');
      }
    }
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          name,
          role,
          phone,
        }
      }
    });
    
    if (error) throw error;
    
    // Check if user was created but not confirmed (email confirmation enabled)
    if (data.user && !data.user.email_confirmed_at) {
      // This is expected - user needs to confirm email
      return;
    }
    
    // If user is immediately confirmed, email confirmation is disabled
    if (data.user && data.user.email_confirmed_at) {
      // Email confirmation may be disabled in Supabase Auth settings
    }
  };

  const logout = async (): Promise<void> => {
    try {
      // Revoke tokens globally and sign out
      const { error } = await supabase.auth.signOut({ scope: 'global' } as any);
    } catch (e) {
      // Silent fail for production
    } finally {
      // Fallback: clear any persisted Supabase tokens
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith('sb-') || k.includes('supabase'))
          .forEach((k) => localStorage.removeItem(k));
      } catch {}
      // Clear in‑memory auth state
      setUser(null);
      setSession(null);
      // Hard redirect to ensure fresh state
      window.location.replace('/');
    }
  };

  const isAuthenticated = user !== null;
  const permissions = getUserPermissions(user?.role || 'user');

  const value: AuthContextType = {
    user,
    login,
    signup,
    logout,
    isAuthenticated,
    permissions,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
