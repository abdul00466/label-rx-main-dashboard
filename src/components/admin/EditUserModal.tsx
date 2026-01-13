import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import type { Tables } from '@/integrations/supabase/types';
import type { UserRole } from '@/types/user';

type Profile = Tables<'profiles'>;

interface EditUserModalProps {
  user: Profile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserUpdated: () => void;
}

export const EditUserModal: React.FC<EditUserModalProps> = ({
  user,
  open,
  onOpenChange,
  onUserUpdated,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'user' as UserRole,
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { user: currentUser, permissions } = useAuth();

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name,
        email: user.email,
        role: user.role as UserRole,
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !currentUser) return;

    // Security check: Verify admin permissions
    if (!permissions.canManageUsers) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to update user profiles",
        variant: "destructive"
      });
      return;
    }

    // Security check: Prevent self-role modification
    if (user.user_id === currentUser.id && formData.role !== user.role) {
      toast({
        title: "Security Error",
        description: "You cannot modify your own role",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      
      // Separate updates for role vs other fields for better security
      const isRoleChange = formData.role !== user.role;
      
      if (isRoleChange) {
        // Update role with audit logging (handled by trigger)
        const { error: roleError } = await supabase
          .from('profiles')
          .update({
            role: formData.role,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);

        if (roleError) throw roleError;
      }

      // Update other profile information
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          name: formData.name,
          email: formData.email,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (profileError) throw profileError;

      toast({
        title: "User updated successfully",
        description: `${formData.name}'s profile has been updated.${isRoleChange ? ' Role change has been logged.' : ''}`,
      });

      onUserUpdated();
    } catch (error: any) {
      console.error('Error updating user:', error);
      
      // Provide specific error messages for security violations
      const errorMessage = error.message?.includes('row-level security') 
        ? "Insufficient permissions to update this user"
        : "Failed to update user profile";
      
      toast({
        title: "Error updating user",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User Avatar */}
          <div className="flex justify-center">
            <Avatar className="h-20 w-20">
              <AvatarImage src={user.avatar_url || undefined} />
              <AvatarFallback className="text-lg">{getInitials(formData.name)}</AvatarFallback>
            </Avatar>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter full name"
                required
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="Enter email address"
                required
              />
            </div>

            <div>
              <Label htmlFor="role">Role</Label>
              <Select
                value={formData.role}
                onValueChange={(value: UserRole) => setFormData(prev => ({ ...prev, role: value }))}
                disabled={user?.user_id === currentUser?.id} // Prevent self-role modification
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="reviewer">Reviewer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              {user?.user_id === currentUser?.id && (
                <p className="text-sm text-muted-foreground mt-1">
                  You cannot modify your own role for security reasons
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update User'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};