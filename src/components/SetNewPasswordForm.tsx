import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const newPasswordSchema = z.object({
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type NewPasswordFormData = z.infer<typeof newPasswordSchema>;

interface SetNewPasswordFormProps {
  onComplete: () => void;
}

export const SetNewPasswordForm: React.FC<SetNewPasswordFormProps> = ({ onComplete }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NewPasswordFormData>({
    resolver: zodResolver(newPasswordSchema),
  });

  const onSubmit = async (data: NewPasswordFormData) => {
    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      });

      if (error) {
        throw error;
      }

      toast({
        title: "Password updated",
        description: "Your password has been reset successfully. You can now log in with your new password.",
      });

      onComplete();
    } catch (error: unknown) {
      console.error('Password reset failed:', error);
      toast({
        title: "Password reset failed",
        description: (error as Error)?.message || "Failed to reset password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="flex w-[498px] flex-col items-center gap-10 border shadow-[0px_4px_40px_0px_rgba(0,0,0,0.05)] h-[600px] bg-white p-10 rounded-[11px] border-solid border-[#D5E0F4] max-md:w-[90%] max-md:max-w-[450px] max-md:p-[30px] max-sm:w-[95%] max-sm:gap-[30px] max-sm:p-5">
      <header className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
          <Lock className="w-8 h-8 text-blue-600" />
        </div>
        <h1 className="self-stretch text-[#393939] text-center text-[34px] font-medium tracking-[-1.36px] relative max-sm:text-[28px] max-sm:tracking-[-1px]">
          Set New Password
        </h1>
        <p className="text-[#666] text-sm mt-2">
          Please enter your new password below
        </p>
      </header>

      <form 
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col justify-center items-end gap-5 self-stretch relative max-sm:gap-[15px]"
        noValidate
      >
        <div className="flex h-[77px] flex-col items-start gap-[5px] self-stretch relative">
          <label 
            htmlFor="password"
            className="self-stretch text-[#242424] text-xs font-medium leading-[22.2px] capitalize relative"
          >
            New Password
          </label>
          <div className="flex flex-col items-start gap-0.5 self-stretch relative">
            <div className="flex h-[50px] items-center gap-2.5 self-stretch rounded border relative justify-between bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus-within:ring-2 focus-within:ring-[#0087FF] focus-within:border-transparent">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="Enter your new password"
                className="text-[#3F3F3F] text-sm font-light leading-[25.9px] relative flex-1 bg-transparent focus:outline-none"
                aria-invalid={errors.password ? 'true' : 'false'}
                aria-describedby={errors.password ? 'password-error' : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="w-6 h-6 flex items-center justify-center text-[#8D8D8D] hover:text-[#3F3F3F] transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff size={24} />
                ) : (
                  <Eye size={24} />
                )}
              </button>
            </div>
            {errors.password && (
              <span id="password-error" className="text-red-500 text-xs mt-1" role="alert">
                {errors.password.message}
              </span>
            )}
          </div>
        </div>

        <div className="flex h-[77px] flex-col items-start gap-[5px] self-stretch relative">
          <label 
            htmlFor="confirmPassword"
            className="self-stretch text-[#242424] text-xs font-medium leading-[22.2px] capitalize relative"
          >
            Confirm New Password
          </label>
          <div className="flex flex-col items-start gap-0.5 self-stretch relative">
            <div className="flex h-[50px] items-center gap-2.5 self-stretch rounded border relative justify-between bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus-within:ring-2 focus-within:ring-[#0087FF] focus-within:border-transparent">
              <input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                {...register('confirmPassword')}
                placeholder="Confirm your new password"
                className="text-[#3F3F3F] text-sm font-light leading-[25.9px] relative flex-1 bg-transparent focus:outline-none"
                aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="w-6 h-6 flex items-center justify-center text-[#8D8D8D] hover:text-[#3F3F3F] transition-colors"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? (
                  <EyeOff size={24} />
                ) : (
                  <Eye size={24} />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <span id="confirm-password-error" className="text-red-500 text-xs mt-1" role="alert">
                {errors.confirmPassword.message}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center items-center gap-2.5 self-stretch relative mt-5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="text-white text-center text-sm font-medium capitalize relative gap-2.5 self-stretch bg-[#0087FF] px-[25px] py-5 rounded-[5px] hover:bg-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>
    </section>
  );
};