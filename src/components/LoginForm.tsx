import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ResetPasswordModal } from "./ResetPasswordModal";
import { TurnstileWidget } from "./TurnstileWidget";
import { isAdminPlatform, isStaging } from "@/utils/platform";

const createLoginSchema = () => {
  const baseSchema = {
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  };

  if (isStaging()) {
    return z.object({
      ...baseSchema,
      turnstileToken: z.string().optional(),
    });
  }

  return z.object({
    ...baseSchema,
    turnstileToken: z
      .string()
      .min(1, "Please complete the security verification"),
  });
};

type LoginFormData = z.infer<ReturnType<typeof createLoginSchema>>;

interface LoginFormProps {
  onSwitchToSignUp: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSwitchToSignUp }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const loginSchema = createLoginSchema();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true);
    try {
      await login(
        data.email,
        data.password,
        undefined,
        undefined,
        data.turnstileToken
      );

      // Navigation is handled by AuthContext based on platform and role
    } catch (error) {
      console.error("Login failed:", error);
      alert("Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <section className="flex w-[498px] flex-col items-center gap-10 border shadow-[0px_4px_40px_0px_rgba(0,0,0,0.05)] h-[600px] bg-white p-10 rounded-[11px] border-solid border-[#D5E0F4] max-md:w-[90%] max-md:max-w-[450px] max-md:p-[30px] max-sm:w-[95%] max-sm:gap-[30px] max-sm:p-5">
      <header>
        <h1 className="self-stretch text-[#393939] text-center text-[34px] font-medium tracking-[-1.36px] relative max-sm:text-[28px] max-sm:tracking-[-1px]">
          Login
        </h1>
      </header>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col justify-center items-end gap-5 self-stretch relative max-sm:gap-[15px]"
        noValidate
      >
        <div className="flex h-[77px] flex-col items-start gap-[5px] self-stretch relative">
          <label
            htmlFor="email"
            className="self-stretch text-[#242424] text-xs font-medium leading-[22.2px] capitalize relative"
          >
            Email
          </label>
          <div className="flex flex-col items-start gap-0.5 self-stretch relative">
            <input
              id="email"
              type="email"
              {...register("email")}
              placeholder="Enter your email"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] relative h-[50px] gap-2.5 self-stretch rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
              aria-invalid={errors.email ? "true" : "false"}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
            {errors.email && (
              <span
                id="email-error"
                className="text-red-500 text-xs mt-1"
                role="alert"
              >
                {errors.email.message}
              </span>
            )}
          </div>
        </div>

        <div className="flex h-[77px] flex-col items-start gap-[5px] self-stretch relative">
          <label
            htmlFor="password"
            className="self-stretch text-[#242424] text-xs font-medium leading-[22.2px] capitalize relative"
          >
            Password
          </label>
          <div className="flex flex-col items-start gap-0.5 self-stretch relative">
            <div className="flex h-[50px] items-center gap-2.5 self-stretch rounded border relative justify-between bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus-within:ring-2 focus-within:ring-[#0087FF] focus-within:border-transparent">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                {...register("password")}
                placeholder="Enter your password"
                className="text-[#3F3F3F] text-sm font-light leading-[25.9px] relative flex-1 bg-transparent focus:outline-none"
                aria-invalid={errors.password ? "true" : "false"}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
              />
              <button
                type="button"
                onClick={togglePasswordVisibility}
                className="w-6 h-6 flex items-center justify-center text-[#8D8D8D] hover:text-[#3F3F3F] transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={24} /> : <Eye size={24} />}
              </button>
            </div>
            {errors.password && (
              <span
                id="password-error"
                className="text-red-500 text-xs mt-1"
                role="alert"
              >
                {errors.password.message}
              </span>
            )}
          </div>
        </div>

        {/* Turnstile Captcha */}
        <TurnstileWidget
          name="turnstileToken"
          control={control}
          className="flex justify-center"
        />

        <button
          type="button"
          className="text-[#0087FF] text-center text-sm font-medium capitalize relative gap-2.5 px-0 py-[5px] hover:text-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded"
          onClick={() => setShowResetModal(true)}
        >
          Forgot Password?
        </button>
      </form>

      <div className="flex flex-col justify-center items-center gap-2.5 self-stretch relative">
        <button
          type="submit"
          form="login-form"
          disabled={isSubmitting}
          onClick={handleSubmit(onSubmit)}
          className="text-white text-center text-sm font-medium capitalize relative gap-2.5 self-stretch bg-[#0087FF] px-[25px] py-5 rounded-[5px] hover:bg-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
        <div className="flex items-center gap-[5px] relative">
          <span className="text-[#3F3F3F] text-center text-xs font-light leading-[22.2px] relative">
            Don't have an account?
          </span>
          {!isAdminPlatform() && (
            <button
              type="button"
              className="text-[#0087FF] text-center text-xs font-medium leading-[22.2px] capitalize relative px-0 py-0.5 hover:text-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded"
              onClick={onSwitchToSignUp}
            >
              Sign Up
            </button>
          )}
        </div>
      </div>

      <ResetPasswordModal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
      />
    </section>
  );
};
