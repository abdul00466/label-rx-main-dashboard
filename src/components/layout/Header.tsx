
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Settings, LogOut, Menu } from 'lucide-react';
import { getNavigationItems } from '@/utils/navigation';

interface HeaderProps {
  userName?: string;
  title?: string;
}


export const Header: React.FC<HeaderProps> = ({ title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    if (user) {
      loadUserProfile();
    }
  }, [user]);

  const loadUserProfile = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('avatar_url, name')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profile) {
        if (profile.avatar_url) {
          setAvatarUrl(profile.avatar_url);
        }
        if (profile.name) {
          setDisplayName(profile.name);
        }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };
  
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleProfileSettings = () => {
    let accountPath = '/account';
    if (user?.role === 'admin') {
      accountPath = '/admin/account';
    } else if (user?.role === 'reviewer') {
      accountPath = '/reviewer/account';
    }
    navigate(accountPath);
    setIsSheetOpen(false);
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    setIsSheetOpen(false);
  };

  const navigationItems = getNavigationItems(user?.role || 'user');
  const currentPath = location.pathname;

  return (
    <header className="flex w-full justify-between items-center absolute h-[70px] box-border bg-card px-10 py-5 border-b border-border left-0 top-0 max-md:px-5 max-md:py-[15px] max-sm:h-[60px] max-sm:px-[15px] max-sm:py-2.5 z-50">
      <Logo />
      {title && (
        <div className="text-foreground text-lg font-semibold max-sm:hidden">
          {title}
        </div>
      )}
      
      {isMobile ? (
        <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
          <SheetTrigger asChild>
            <button className="p-2 hover:bg-accent rounded-md transition-colors">
              <Menu className="h-6 w-6" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80 bg-background border-l border-border">
            <SheetHeader className="border-b border-border pb-4 mb-6">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={avatarUrl} alt="Profile picture" />
                  <AvatarFallback className="text-lg">
                    {displayName?.[0]?.toUpperCase() || user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left">
                  <SheetTitle className="text-lg">
                    {displayName || user?.email?.split('@')[0] || 'User'}
                  </SheetTitle>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                </div>
              </div>
            </SheetHeader>
            
            <nav className="flex flex-col space-y-1">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPath === item.path;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigate(item.path)}
                    className={`${
                      isActive
                        ? 'bg-primary/10 text-primary border-l-2 border-l-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                    } flex items-center gap-3 px-4 py-3 text-left rounded-md transition-colors w-full`}
                  >
                    <Icon size={20} className="flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            
            <div className="absolute bottom-6 left-6 right-6 pt-6 border-t border-border">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 text-destructive hover:text-destructive/80 hover:bg-destructive/5 rounded-md transition-colors w-full"
              >
                <LogOut size={20} className="flex-shrink-0" />
                <span>Log Out</span>
              </button>
            </div>
          </SheetContent>
        </Sheet>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2.5 hover:bg-accent hover:text-accent-foreground rounded-md px-2 py-1 transition-colors cursor-pointer">
            <Avatar className="h-6 w-6">
              <AvatarImage src={avatarUrl} alt="Profile picture" />
              <AvatarFallback className="text-xs">
                {displayName?.[0]?.toUpperCase() || user?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="text-foreground text-base font-normal leading-[29.6px]">
              {displayName || user?.email?.split('@')[0] || 'User'}
            </div>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent align="end" className="w-56 bg-background border border-border">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleProfileSettings}>
              <Settings className="mr-2 h-4 w-4" />
              <span>Profile Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  );
};
