import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { NotificationItem } from '@/components/NotificationItem';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CheckCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import type { Notification } from '@/types/notification';

const NotificationPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [displayedCount, setDisplayedCount] = useState(10);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();
  
  useEffect(() => {
    if (user) {
      loadNotifications();
      const cleanup = setupRealtimeSubscription();
      return cleanup;
    }
  }, [user?.id]); // Only re-run when user ID changes, not the whole user object

  // Remove duplicate notifications by content
  const deduplicateNotifications = (list: Notification[]) => {
    const seen = new Set<string>();
    const result: Notification[] = [];
    for (const n of list) {
      const key = `${n.type}|${n.title}|${n.message}|${n.productId ?? ''}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(n);
      }
    }
    return result;
  };

  const setupRealtimeSubscription = () => {
    if (!user) return;

    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${user.id}`
        },
        (payload) => {
          const newNotification: Notification = {
            id: payload.new.id,
            type: payload.new.type as 'info' | 'success' | 'warning' | 'error',
            title: payload.new.title,
            message: payload.new.message,
            timestamp: payload.new.created_at,
            isRead: false,
            productId: payload.new.email_data?.product_id,
            productName: payload.new.email_data?.product_name,
          };
          
          // Check if notification already exists to prevent duplicates (by id or content)
          setNotifications(prev => {
            const exists = prev.some(n =>
              n.id === newNotification.id ||
              (n.type === newNotification.type &&
               n.title === newNotification.title &&
               n.message === newNotification.message &&
               (n.productId ?? null) === (newNotification.productId ?? null))
            );
            if (exists) return prev;
            return [newNotification, ...prev];
          });
          
          // Show toast for new notification
          toast({
            title: newNotification.title,
            description: newNotification.message,
            variant: newNotification.type === 'error' ? 'destructive' : 'default',
          });
        }
      )
      .subscribe();

    // Return cleanup function
    return () => {
      supabase.removeChannel(channel);
    };
  };

  const loadNotifications = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Get notifications for the current user
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('recipient_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading notifications:', error);
        return;
      }

      // Transform the data to match our Notification interface
      const transformedNotifications: Notification[] = (data || []).map(item => {
        // Parse email_data to extract product information if available
        const emailData = item.email_data as any;
        
        // Determine notification type based on message content
        let type: 'info' | 'success' | 'warning' | 'error' = 'info';
        if (item.message.toLowerCase().includes('approved')) {
          type = 'success';
        } else if (item.message.toLowerCase().includes('rejected')) {
          type = 'error';
        } else if (item.message.toLowerCase().includes('review') || item.message.toLowerCase().includes('assigned')) {
          type = 'warning';
        }

        return {
          id: item.id,
          type,
          title: item.title,
          message: item.message,
          timestamp: item.created_at,
          isRead: item.is_read || false,
          productId: emailData?.product_id,
          productName: emailData?.product_name,
        };
      });

      setNotifications(deduplicateNotifications(transformedNotifications));
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const unreadCount = notifications.filter(n => !n.isRead).length;
  const displayedNotifications = notifications.slice(0, displayedCount);
  const hasMore = displayedCount < notifications.length;

  const handleMarkAsRead = async (id: string) => {
    try {
      // Update in database
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);

      if (error) {
        console.error('Error marking notification as read:', error);
        return;
      }

      // Update local state
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === id 
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user) return;

    try {
      // Update all unread notifications in database
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', user.id)
        .eq('is_read', false);

      if (error) {
        console.error('Error marking all notifications as read:', error);
        return;
      }

      // Update local state
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, isRead: true }))
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const handleLoadMore = () => {
    setDisplayedCount(prev => Math.min(prev + 10, notifications.length));
  };

  return (
    <DashboardLayout activeMenuItem="notification">
      <div className="w-full h-full flex flex-col p-6">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground">Notifications</h1>
              <p className="text-muted-foreground mt-2">
                Stay updated with your product submissions
                {unreadCount > 0 && (
                  <span className="ml-2 text-primary font-medium">
                    ({unreadCount} unread)
                  </span>
                )}
              </p>
            </div>
            
            {unreadCount > 0 && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleMarkAllAsRead}
                className="flex items-center gap-2"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all as read
              </Button>
            )}
          </div>
        </div>
        
        
        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">Loading Notifications</h3>
              <p className="text-muted-foreground">Please wait while we fetch your notifications</p>
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM11 19H6a2 2 0 01-2-2V7a2 2 0 012-2h10a2 2 0 012 2v5" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">No Notifications</h3>
              <p className="text-muted-foreground">You're all caught up! New notifications will appear here</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            <ScrollArea className="flex-1 h-[calc(100vh-200px)]">
              <div className="space-y-3 pr-4">
                {displayedNotifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onMarkAsRead={handleMarkAsRead}
                  />
                ))}
              </div>
            </ScrollArea>
            
            {hasMore && (
              <div className="mt-4 text-center">
                <Button 
                  variant="outline" 
                  onClick={handleLoadMore}
                  className="w-full"
                >
                  Load More ({notifications.length - displayedCount} remaining)
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default NotificationPage;