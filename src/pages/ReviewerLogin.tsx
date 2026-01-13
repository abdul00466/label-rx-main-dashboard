import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff, UserCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ResetPasswordModal } from "@/components/ResetPasswordModal";
import { BackgroundGrid } from "@/components/BackgroundGrid";
import { Logo } from "@/components/Logo";
import { Footer } from "@/components/Footer";

const reviewerLoginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type ReviewerLoginFormData = z.infer<typeof reviewerLoginSchema>;

const ReviewerLogin: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<ReviewerLoginFormData>({
    resolver: zodResolver(reviewerLoginSchema),
  });

  const onSubmit = async (data: ReviewerLoginFormData) => {
    setIsSubmitting(true);
    try {
      // Attempt login with reviewer role enforcement
      await login(data.email, data.password, "reviewer");
    } catch (error: unknown) {
      console.error("Reviewer login failed:", error);

      // Check if the error is related to insufficient privileges
      if (
        (error as Error)?.message?.includes("role") ||
        (error as Error)?.message?.includes("reviewer")
      ) {
        setError("email", {
          type: "manual",
          message: "This account does not have reviewer privileges",
        });
      } else {
        setError("email", {
          type: "manual",
          message: "Invalid credentials or insufficient privileges",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <BackgroundGrid />

      <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10">
        <div className="mb-8">
          <Logo />
        </div>

        <section className="flex w-[498px] flex-col items-center gap-10 border shadow-[0px_4px_40px_0px_rgba(0,0,0,0.05)] h-[600px] bg-white p-10 rounded-[11px] border-solid border-[#D5E0F4] max-md:w-[90%] max-md:max-w-[450px] max-md:p-[30px] max-sm:w-[95%] max-sm:gap-[30px] max-sm:p-5">
          <header className="text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <UserCheck className="w-8 h-8 text-[#0087FF]" />
              <h1 className="self-stretch text-[#393939] text-center text-[34px] font-medium tracking-[-1.36px] relative max-sm:text-[28px] max-sm:tracking-[-1px]">
                Reviewer Login
              </h1>
            </div>
            <p className="text-[#8D8D8D] text-sm">
              Access for authorized reviewers
            </p>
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
                Reviewer Email
              </label>
              <div className="flex flex-col items-start gap-0.5 self-stretch relative">
                <input
                  id="email"
                  type="email"
                  {...register("email")}
                  placeholder="Enter your reviewer email"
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
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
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
              form="reviewer-login-form"
              disabled={isSubmitting}
              onClick={handleSubmit(onSubmit)}
              className="text-white text-center text-sm font-medium capitalize relative gap-2.5 self-stretch bg-[#0087FF] px-[25px] py-5 rounded-[5px] hover:bg-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? "Verifying Reviewer Access..."
                : "Login as Reviewer"}
            </button>

            <div className="flex items-center gap-[5px] relative">
              <span className="text-[#8D8D8D] text-center text-xs font-light leading-[22.2px] relative">
                Regular user?
              </span>
              <button
                type="button"
                className="text-[#0087FF] text-center text-xs font-medium leading-[22.2px] capitalize relative px-0 py-0.5 hover:text-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded"
                onClick={() => navigate("/")}
              >
                User Login
              </button>
            </div>
          </div>

          <ResetPasswordModal
            isOpen={showResetModal}
            onClose={() => setShowResetModal(false)}
          />
        </section>
      </div>

      <Footer />
    </div>
  );
};

export default ReviewerLogin;
