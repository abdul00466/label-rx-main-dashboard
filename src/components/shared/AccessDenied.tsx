import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface AccessDeniedProps {
  title?: string;
  description?: string;
  showLogout?: boolean;
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  title = 'Access denied',
  description = 'You do not have permission to access this portal.',
  showLogout = true,
}) => {
  const { logout, isAuthenticated } = useAuth();
  
  return (
    <main className="min-h-[60vh] w-full flex items-center justify-center px-4">
      <section className="max-w-lg w-full border border-[#D5E0F4] rounded-[11px] bg-white shadow-[0px_4px_40px_0px_rgba(0,0,0,0.05)] p-6 text-center">
        <h1 className="text-[26px] font-medium tracking-[-0.5px] text-[#393939] mb-2">{title}</h1>
        <p className="text-[#6B7280] text-sm mb-4">{description}</p>
        {showLogout && isAuthenticated ? (
          <button
            onClick={logout}
            className="bg-[#0087FF] text-white text-sm px-4 py-2 rounded hover:bg-[#0066CC] transition-colors"
          >
            Sign out
          </button>
        ) : null}
      </section>
    </main>
  );
};

export default AccessDenied;
