import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';
import { Eye, EyeOff } from 'lucide-react';
import { sanitizeUserInput, isValidEmail, isValidName, canAssignRole, isRateLimited, logSecurityEvent } from '@/utils/security';

const createUserSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['user', 'reviewer', 'admin'] as const),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().optional(),
});

type CreateUserFormData = z.infer<typeof createUserSchema>;

interface CreateUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserCreated: () => void;
}

export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  open,
  onOpenChange,
  onUserCreated,
}) => {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const { user: currentUser, permissions } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
  });

  const watchedRole = watch('role');

  const onSubmit = async (data: CreateUserFormData) => {
    // Security checks before processing
    if (!currentUser || !permissions.canManageUsers) {
      logSecurityEvent('Unauthorized user creation attempt', { 
        userId: currentUser?.id,
        targetEmail: data.email 
      });
      toast({
        title: "Access Denied",
        description: "You don't have permission to create users",
        variant: "destructive"
      });
      return;
    }

    // Rate limiting check
    if (isRateLimited(`create-user-${currentUser.id}`, 3, 300000)) { // 3 attempts per 5 minutes
      toast({
        title: "Too Many Requests",
        description: "Please wait before creating another user",
        variant: "destructive"
      });
      return;
    }

    // Validate role assignment permissions
    if (!canAssignRole(currentUser.role || 'user', data.role)) {
      logSecurityEvent('Unauthorized role assignment attempt', {
        userId: currentUser.id,
        targetRole: data.role
      });
      toast({
        title: "Access Denied", 
        description: "You don't have permission to assign this role",
        variant: "destructive"
      });
      return;
    }

    // Input validation and sanitization
    const sanitizedData = {
      ...data,
      name: sanitizeUserInput(data.name),
      email: data.email.toLowerCase().trim(),
      phone: data.phone ? sanitizeUserInput(data.phone) : null,
    };

    // Additional validation
    if (!isValidEmail(sanitizedData.email)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive"
      });
      return;
    }

    if (!isValidName(sanitizedData.name)) {
      toast({
        title: "Invalid Name",
        description: "Name must be 2-100 characters and contain only letters, spaces, hyphens, and apostrophes",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Create user with enhanced security
      const { error } = await supabase.auth.signUp({
        email: sanitizedData.email,
        password: data.password,
        options: {
          data: {
            name: sanitizedData.name,
            role: sanitizedData.role,
            phone: sanitizedData.phone,
          },
        },
      });

      if (error) {
        // Log security-relevant errors
        if (error.message.includes('already registered')) {
          logSecurityEvent('Duplicate user creation attempt', {
            email: sanitizedData.email,
            createdBy: currentUser.id
          });
        }
        throw error;
      }

      // Log successful user creation
      logSecurityEvent('User created successfully', {
        email: sanitizedData.email,
        role: sanitizedData.role,
        createdBy: currentUser.id
      });

      toast({
        title: "User Created Successfully",
        description: `${sanitizedData.name} has been created with ${sanitizedData.role} role`,
      });

      reset();
      onUserCreated();
      onOpenChange(false);
    } catch (error: unknown) {
      console.error('Error creating user:', error);
      
      const errorMessage = (error as Error)?.message || 'Failed to create user';
      const isSecurityError = errorMessage.includes('already registered') || 
                             errorMessage.includes('permission') ||
                             errorMessage.includes('unauthorized');
      
      toast({
        title: "Error Creating User",
        description: isSecurityError ? "Security validation failed" : errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              {...register('name')}
              placeholder="Enter full name"
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && (
              <p className="text-sm text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              {...register('email')}
              placeholder="Enter email address"
              className={errors.email ? 'border-red-500' : ''}
            />
            {errors.email && (
              <p className="text-sm text-red-500">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select onValueChange={(value) => setValue('role', value as UserRole)}>
              <SelectTrigger className={errors.role ? 'border-red-500' : ''}>
                <SelectValue placeholder="Select user role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="reviewer">Reviewer</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-sm text-red-500">{errors.role.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="Enter password"
                className={`pr-10 ${errors.password ? 'border-red-500' : ''}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number (Optional)</Label>
            <Input
              id="phone"
              {...register('phone')}
              placeholder="Enter phone number"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};