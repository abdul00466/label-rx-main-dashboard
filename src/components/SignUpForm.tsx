import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { UserRole } from "@/types/user";
import { getCurrentPlatform, isStaging } from "@/utils/platform";
import { TurnstileWidget } from "./TurnstileWidget";

// Create platform-aware schema
const createSignUpSchema = (platform: "user" | "admin" | "reviewer") => {
  const baseSchema = {
    companyName: z
      .string()
      .min(2, "Company name must be at least 2 characters")
      .max(100, "Company name must be less than 100 characters")
      .regex(
        /^[a-zA-Z0-9\s&.,'-]+$/,
        "Company name contains invalid characters"
      ),
    fullName: z
      .string()
      .min(2, "Full name must be at least 2 characters")
      .max(50, "Full name must be less than 50 characters")
      .regex(
        /^[a-zA-Z\s'-]+$/,
        "Full name can only contain letters, spaces, apostrophes, and hyphens"
      ),
    email: z
      .string()
      .email("Please enter a valid email address")
      .min(5, "Email must be at least 5 characters")
      .max(100, "Email must be less than 100 characters")
      .toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be less than 128 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character"
      ),
    confirmPassword: z
      .string()
      .min(8, "Password must be at least 8 characters"),
    phoneNumber: z
      .string()
      .min(5, "Phone number must be at least 5 digits")
      .max(15, "Phone number must be less than 15 digits")
      .regex(
        /^[0-9\s()-]+$/,
        "Phone number can only contain numbers, spaces, parentheses, and hyphens"
      ),
    streetAddress: z
      .string()
      .min(5, "Street address must be at least 5 characters")
      .max(100, "Street address must be less than 100 characters"),
    city: z
      .string()
      .min(2, "City must be at least 2 characters")
      .max(50, "City must be less than 50 characters")
      .regex(
        /^[a-zA-Z\s'-]+$/,
        "City can only contain letters, spaces, apostrophes, and hyphens"
      ),
    stateRegion: z
      .string()
      .min(2, "State/Region must be at least 2 characters")
      .max(50, "State/Region must be less than 50 characters"),
    postalCode: z
      .string()
      .min(3, "Postal code must be at least 3 characters")
      .max(10, "Postal code must be less than 10 characters")
      .regex(/^[a-zA-Z0-9\s-]+$/, "Postal code contains invalid characters"),
    country: z.string().min(1, "Country is required"),
  };

  const turnstileField = isStaging()
    ? { turnstileToken: z.string().optional() }
    : {
        turnstileToken: z
          .string()
          .min(1, "Please complete the security verification"),
      };

  const fullSchema = { ...baseSchema, ...turnstileField };

  // Add role field only for admin platform
  if (platform === "admin") {
    return z
      .object({
        ...fullSchema,
        role: z.enum(["user", "reviewer", "admin"] as const, {
          required_error: "Please select a user role",
        }),
      })
      .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
      });
  } else {
    // User platform - no role selection needed
    // Reviewer platform should not have signup, but handle gracefully
    return z
      .object(fullSchema)
      .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ["confirmPassword"],
      });
  }
};

type SignUpFormData = z.infer<ReturnType<typeof createSignUpSchema>>;

interface SignUpFormProps {
  onSwitchToLogin: () => void;
}

export const SignUpForm: React.FC<SignUpFormProps> = ({ onSwitchToLogin }) => {
  const platform = getCurrentPlatform();
  const signUpSchema = createSignUpSchema(platform);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCountryCode, setSelectedCountryCode] = useState("+1");
  const [emailSent, setEmailSent] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const navigate = useNavigate();
  const { signup, login } = useAuth();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
  });

  // Auto-set role to 'user' on user platform
  useEffect(() => {
    if (platform === "user") {
      setValue("role" as keyof SignUpFormData, "user" as any);
    }
  }, [platform, setValue]);

  const onSubmit = async (data: SignUpFormData) => {
    setIsSubmitting(true);
    try {
      // Combine country code and phone number
      const fullPhoneNumber = selectedCountryCode + data.phoneNumber;

      // Determine role based on platform
      const userRole = platform === "user" ? "user" : (data as any).role;

      // Use the actual password the user chose
      await signup(
        data.email,
        data.password,
        data.fullName,
        userRole as UserRole,
        fullPhoneNumber,
        data.turnstileToken
      );

      // Show success message instead of navigating
      setEmailSent(true);
      setUserEmail(data.email);
    } catch (error) {
      console.error("Sign up failed:", error);
      alert("Sign up failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Show success message if email was sent
  if (emailSent) {
    return (
      <section className="flex w-[700px] flex-col items-center gap-8 border shadow-[0px_4px_40px_0px_rgba(0,0,0,0.05)] bg-white p-10 rounded-[11px] border-solid border-[#D5E0F4] max-md:w-[90%] max-md:max-w-[650px] max-md:p-[30px] max-sm:w-[95%] max-sm:gap-6 max-sm:p-5">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h1 className="text-[#393939] text-center text-[34px] font-medium tracking-[-1.36px] mb-4 max-sm:text-[28px] max-sm:tracking-[-1px]">
            Check Your Email
          </h1>
          <p className="text-[#3F3F3F] text-center text-lg mb-6">
            We sent you an email to activate your account, continue from that
            link.
          </p>
          <p className="text-[#8D8D8D] text-center text-sm mb-8">
            We sent an activation email to <strong>{userEmail}</strong>
          </p>
          <button
            onClick={() => {
              setEmailSent(false);
              setUserEmail("");
            }}
            className="text-[#0087FF] text-center text-sm font-medium capitalize hover:text-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded px-4 py-2"
          >
            Back to Sign Up
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="flex w-[700px] flex-col items-center gap-8 border shadow-[0px_4px_40px_0px_rgba(0,0,0,0.05)] bg-white p-10 rounded-[11px] border-solid border-[#D5E0F4] max-md:w-[90%] max-md:max-w-[650px] max-md:p-[30px] max-sm:w-[95%] max-sm:gap-6 max-sm:p-5">
      <header>
        <h1 className="text-[#393939] text-center text-[34px] font-medium tracking-[-1.36px] max-sm:text-[28px] max-sm:tracking-[-1px]">
          Sign Up
        </h1>
      </header>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5 w-full"
        noValidate
      >
        {/* Company Name and Full Name Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="companyName"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Company Name
            </label>
            <input
              id="companyName"
              type="text"
              {...register("companyName")}
              placeholder="Type In"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.companyName && (
              <span className="text-red-500 text-xs mt-1">
                {errors.companyName.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="fullName"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              {...register("fullName")}
              placeholder="Enter your full name"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.fullName && (
              <span className="text-red-500 text-xs mt-1">
                {errors.fullName.message}
              </span>
            )}
          </div>
        </div>

        {/* Email and Password Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="email"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              {...register("email")}
              placeholder="Enter your email"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.email && (
              <span className="text-red-500 text-xs mt-1">
                {errors.email.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="password"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              {...register("password")}
              placeholder="Choose your password"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.password && (
              <span className="text-red-500 text-xs mt-1">
                {errors.password.message}
              </span>
            )}
          </div>
        </div>

        {/* Confirm Password and Phone Number Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="confirmPassword"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              {...register("confirmPassword")}
              placeholder="Confirm your password"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.confirmPassword && (
              <span className="text-red-500 text-xs mt-1">
                {errors.confirmPassword.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="phoneNumber"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Phone Number
            </label>
            <div className="flex gap-2">
              <Select
                value={selectedCountryCode}
                onValueChange={setSelectedCountryCode}
              >
                <SelectTrigger className="w-20 h-[50px] border-[#D5E0F4] focus:ring-[#0087FF]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[200px]">
                  <SelectItem value="+1">🇺🇸 +1</SelectItem>
                  <SelectItem value="+7">🇷🇺 +7</SelectItem>
                  <SelectItem value="+20">🇪🇬 +20</SelectItem>
                  <SelectItem value="+27">🇿🇦 +27</SelectItem>
                  <SelectItem value="+30">🇬🇷 +30</SelectItem>
                  <SelectItem value="+31">🇳🇱 +31</SelectItem>
                  <SelectItem value="+32">🇧🇪 +32</SelectItem>
                  <SelectItem value="+33">🇫🇷 +33</SelectItem>
                  <SelectItem value="+34">🇪🇸 +34</SelectItem>
                  <SelectItem value="+36">🇭🇺 +36</SelectItem>
                  <SelectItem value="+39">🇮🇹 +39</SelectItem>
                  <SelectItem value="+40">🇷🇴 +40</SelectItem>
                  <SelectItem value="+41">🇨🇭 +41</SelectItem>
                  <SelectItem value="+43">🇦🇹 +43</SelectItem>
                  <SelectItem value="+44">🇬🇧 +44</SelectItem>
                  <SelectItem value="+45">🇩🇰 +45</SelectItem>
                  <SelectItem value="+46">🇸🇪 +46</SelectItem>
                  <SelectItem value="+47">🇳🇴 +47</SelectItem>
                  <SelectItem value="+48">🇵🇱 +48</SelectItem>
                  <SelectItem value="+49">🇩🇪 +49</SelectItem>
                  <SelectItem value="+51">🇵🇪 +51</SelectItem>
                  <SelectItem value="+52">🇲🇽 +52</SelectItem>
                  <SelectItem value="+53">🇨🇺 +53</SelectItem>
                  <SelectItem value="+54">🇦🇷 +54</SelectItem>
                  <SelectItem value="+55">🇧🇷 +55</SelectItem>
                  <SelectItem value="+56">🇨🇱 +56</SelectItem>
                  <SelectItem value="+57">🇨🇴 +57</SelectItem>
                  <SelectItem value="+58">🇻🇪 +58</SelectItem>
                  <SelectItem value="+60">🇲🇾 +60</SelectItem>
                  <SelectItem value="+61">🇦🇺 +61</SelectItem>
                  <SelectItem value="+62">🇮🇩 +62</SelectItem>
                  <SelectItem value="+63">🇵🇭 +63</SelectItem>
                  <SelectItem value="+64">🇳🇿 +64</SelectItem>
                  <SelectItem value="+65">🇸🇬 +65</SelectItem>
                  <SelectItem value="+66">🇹🇭 +66</SelectItem>
                  <SelectItem value="+81">🇯🇵 +81</SelectItem>
                  <SelectItem value="+82">🇰🇷 +82</SelectItem>
                  <SelectItem value="+84">🇻🇳 +84</SelectItem>
                  <SelectItem value="+86">🇨🇳 +86</SelectItem>
                  <SelectItem value="+90">🇹🇷 +90</SelectItem>
                  <SelectItem value="+91">🇮🇳 +91</SelectItem>
                  <SelectItem value="+92">🇵🇰 +92</SelectItem>
                  <SelectItem value="+93">🇦🇫 +93</SelectItem>
                  <SelectItem value="+94">🇱🇰 +94</SelectItem>
                  <SelectItem value="+95">🇲🇲 +95</SelectItem>
                  <SelectItem value="+98">🇮🇷 +98</SelectItem>
                  <SelectItem value="+212">🇲🇦 +212</SelectItem>
                  <SelectItem value="+213">🇩🇿 +213</SelectItem>
                  <SelectItem value="+216">🇹🇳 +216</SelectItem>
                  <SelectItem value="+218">🇱🇾 +218</SelectItem>
                  <SelectItem value="+220">🇬🇲 +220</SelectItem>
                  <SelectItem value="+221">🇸🇳 +221</SelectItem>
                  <SelectItem value="+222">🇲🇷 +222</SelectItem>
                  <SelectItem value="+223">🇲🇱 +223</SelectItem>
                  <SelectItem value="+224">🇬🇳 +224</SelectItem>
                  <SelectItem value="+225">🇨🇮 +225</SelectItem>
                  <SelectItem value="+226">🇧🇫 +226</SelectItem>
                  <SelectItem value="+227">🇳🇪 +227</SelectItem>
                  <SelectItem value="+228">🇹🇬 +228</SelectItem>
                  <SelectItem value="+229">🇧🇯 +229</SelectItem>
                  <SelectItem value="+230">🇲🇺 +230</SelectItem>
                  <SelectItem value="+231">🇱🇷 +231</SelectItem>
                  <SelectItem value="+232">🇸🇱 +232</SelectItem>
                  <SelectItem value="+233">🇬🇭 +233</SelectItem>
                  <SelectItem value="+234">🇳🇬 +234</SelectItem>
                  <SelectItem value="+235">🇹🇩 +235</SelectItem>
                  <SelectItem value="+236">🇨🇫 +236</SelectItem>
                  <SelectItem value="+237">🇨🇲 +237</SelectItem>
                  <SelectItem value="+238">🇨🇻 +238</SelectItem>
                  <SelectItem value="+239">🇸🇹 +239</SelectItem>
                  <SelectItem value="+240">🇬🇶 +240</SelectItem>
                  <SelectItem value="+241">🇬🇦 +241</SelectItem>
                  <SelectItem value="+242">🇨🇬 +242</SelectItem>
                  <SelectItem value="+243">🇨🇩 +243</SelectItem>
                  <SelectItem value="+244">🇦🇴 +244</SelectItem>
                  <SelectItem value="+245">🇬🇼 +245</SelectItem>
                  <SelectItem value="+246">🇮🇴 +246</SelectItem>
                  <SelectItem value="+248">🇸🇨 +248</SelectItem>
                  <SelectItem value="+249">🇸🇩 +249</SelectItem>
                  <SelectItem value="+250">🇷🇼 +250</SelectItem>
                  <SelectItem value="+251">🇪🇹 +251</SelectItem>
                  <SelectItem value="+252">🇸🇴 +252</SelectItem>
                  <SelectItem value="+253">🇩🇯 +253</SelectItem>
                  <SelectItem value="+254">🇰🇪 +254</SelectItem>
                  <SelectItem value="+255">🇹🇿 +255</SelectItem>
                  <SelectItem value="+256">🇺🇬 +256</SelectItem>
                  <SelectItem value="+257">🇧🇮 +257</SelectItem>
                  <SelectItem value="+258">🇲🇿 +258</SelectItem>
                  <SelectItem value="+260">🇿🇲 +260</SelectItem>
                  <SelectItem value="+261">🇲🇬 +261</SelectItem>
                  <SelectItem value="+262">🇷🇪 +262</SelectItem>
                  <SelectItem value="+263">🇿🇼 +263</SelectItem>
                  <SelectItem value="+264">🇳🇦 +264</SelectItem>
                  <SelectItem value="+265">🇲🇼 +265</SelectItem>
                  <SelectItem value="+266">🇱🇸 +266</SelectItem>
                  <SelectItem value="+267">🇧🇼 +267</SelectItem>
                  <SelectItem value="+268">🇸🇿 +268</SelectItem>
                  <SelectItem value="+269">🇰🇲 +269</SelectItem>
                  <SelectItem value="+290">🇸🇭 +290</SelectItem>
                  <SelectItem value="+291">🇪🇷 +291</SelectItem>
                  <SelectItem value="+297">🇦🇼 +297</SelectItem>
                  <SelectItem value="+298">🇫🇴 +298</SelectItem>
                  <SelectItem value="+299">🇬🇱 +299</SelectItem>
                  <SelectItem value="+350">🇬🇮 +350</SelectItem>
                  <SelectItem value="+351">🇵🇹 +351</SelectItem>
                  <SelectItem value="+352">🇱🇺 +352</SelectItem>
                  <SelectItem value="+353">🇮🇪 +353</SelectItem>
                  <SelectItem value="+354">🇮🇸 +354</SelectItem>
                  <SelectItem value="+355">🇦🇱 +355</SelectItem>
                  <SelectItem value="+356">🇲🇹 +356</SelectItem>
                  <SelectItem value="+357">🇨🇾 +357</SelectItem>
                  <SelectItem value="+358">🇫🇮 +358</SelectItem>
                  <SelectItem value="+359">🇧🇬 +359</SelectItem>
                  <SelectItem value="+370">🇱🇹 +370</SelectItem>
                  <SelectItem value="+371">🇱🇻 +371</SelectItem>
                  <SelectItem value="+372">🇪🇪 +372</SelectItem>
                  <SelectItem value="+373">🇲🇩 +373</SelectItem>
                  <SelectItem value="+374">🇦🇲 +374</SelectItem>
                  <SelectItem value="+375">🇧🇾 +375</SelectItem>
                  <SelectItem value="+376">🇦🇩 +376</SelectItem>
                  <SelectItem value="+377">🇲🇨 +377</SelectItem>
                  <SelectItem value="+378">🇸🇲 +378</SelectItem>
                  <SelectItem value="+380">🇺🇦 +380</SelectItem>
                  <SelectItem value="+381">🇷🇸 +381</SelectItem>
                  <SelectItem value="+382">🇲🇪 +382</SelectItem>
                  <SelectItem value="+383">🇽🇰 +383</SelectItem>
                  <SelectItem value="+385">🇭🇷 +385</SelectItem>
                  <SelectItem value="+386">🇸🇮 +386</SelectItem>
                  <SelectItem value="+387">🇧🇦 +387</SelectItem>
                  <SelectItem value="+389">🇲🇰 +389</SelectItem>
                  <SelectItem value="+420">🇨🇿 +420</SelectItem>
                  <SelectItem value="+421">🇸🇰 +421</SelectItem>
                  <SelectItem value="+423">🇱🇮 +423</SelectItem>
                  <SelectItem value="+500">🇫🇰 +500</SelectItem>
                  <SelectItem value="+501">🇧🇿 +501</SelectItem>
                  <SelectItem value="+502">🇬🇹 +502</SelectItem>
                  <SelectItem value="+503">🇸🇻 +503</SelectItem>
                  <SelectItem value="+504">🇭🇳 +504</SelectItem>
                  <SelectItem value="+505">🇳🇮 +505</SelectItem>
                  <SelectItem value="+506">🇨🇷 +506</SelectItem>
                  <SelectItem value="+507">🇵🇦 +507</SelectItem>
                  <SelectItem value="+508">🇵🇲 +508</SelectItem>
                  <SelectItem value="+509">🇭🇹 +509</SelectItem>
                  <SelectItem value="+590">🇬🇵 +590</SelectItem>
                  <SelectItem value="+591">🇧🇴 +591</SelectItem>
                  <SelectItem value="+592">🇬🇾 +592</SelectItem>
                  <SelectItem value="+593">🇪🇨 +593</SelectItem>
                  <SelectItem value="+594">🇬🇫 +594</SelectItem>
                  <SelectItem value="+595">🇵🇾 +595</SelectItem>
                  <SelectItem value="+596">🇲🇶 +596</SelectItem>
                  <SelectItem value="+597">🇸🇷 +597</SelectItem>
                  <SelectItem value="+598">🇺🇾 +598</SelectItem>
                  <SelectItem value="+599">🇧🇶 +599</SelectItem>
                  <SelectItem value="+670">🇹🇱 +670</SelectItem>
                  <SelectItem value="+672">🇦🇶 +672</SelectItem>
                  <SelectItem value="+673">🇧🇳 +673</SelectItem>
                  <SelectItem value="+674">🇳🇷 +674</SelectItem>
                  <SelectItem value="+675">🇵🇬 +675</SelectItem>
                  <SelectItem value="+676">🇹🇴 +676</SelectItem>
                  <SelectItem value="+677">🇸🇧 +677</SelectItem>
                  <SelectItem value="+678">🇻🇺 +678</SelectItem>
                  <SelectItem value="+679">🇫🇯 +679</SelectItem>
                  <SelectItem value="+680">🇵🇼 +680</SelectItem>
                  <SelectItem value="+681">🇼🇫 +681</SelectItem>
                  <SelectItem value="+682">🇨🇰 +682</SelectItem>
                  <SelectItem value="+683">🇳🇺 +683</SelectItem>
                  <SelectItem value="+684">🇦🇸 +684</SelectItem>
                  <SelectItem value="+685">🇼🇸 +685</SelectItem>
                  <SelectItem value="+686">🇰🇮 +686</SelectItem>
                  <SelectItem value="+687">🇳🇨 +687</SelectItem>
                  <SelectItem value="+688">🇹🇻 +688</SelectItem>
                  <SelectItem value="+689">🇵🇫 +689</SelectItem>
                  <SelectItem value="+690">🇹🇰 +690</SelectItem>
                  <SelectItem value="+691">🇫🇲 +691</SelectItem>
                  <SelectItem value="+692">🇲🇭 +692</SelectItem>
                  <SelectItem value="+850">🇰🇵 +850</SelectItem>
                  <SelectItem value="+852">🇭🇰 +852</SelectItem>
                  <SelectItem value="+853">🇲🇴 +853</SelectItem>
                  <SelectItem value="+855">🇰🇭 +855</SelectItem>
                  <SelectItem value="+856">🇱🇦 +856</SelectItem>
                  <SelectItem value="+880">🇧🇩 +880</SelectItem>
                  <SelectItem value="+886">🇹🇼 +886</SelectItem>
                  <SelectItem value="+960">🇲🇻 +960</SelectItem>
                  <SelectItem value="+961">🇱🇧 +961</SelectItem>
                  <SelectItem value="+962">🇯🇴 +962</SelectItem>
                  <SelectItem value="+963">🇸🇾 +963</SelectItem>
                  <SelectItem value="+964">🇮🇶 +964</SelectItem>
                  <SelectItem value="+965">🇰🇼 +965</SelectItem>
                  <SelectItem value="+966">🇸🇦 +966</SelectItem>
                  <SelectItem value="+967">🇾🇪 +967</SelectItem>
                  <SelectItem value="+968">🇴🇲 +968</SelectItem>
                  <SelectItem value="+970">🇵🇸 +970</SelectItem>
                  <SelectItem value="+971">🇦🇪 +971</SelectItem>
                  <SelectItem value="+972">🇮🇱 +972</SelectItem>
                  <SelectItem value="+973">🇧🇭 +973</SelectItem>
                  <SelectItem value="+974">🇶🇦 +974</SelectItem>
                  <SelectItem value="+975">🇧🇹 +975</SelectItem>
                  <SelectItem value="+976">🇲🇳 +976</SelectItem>
                  <SelectItem value="+977">🇳🇵 +977</SelectItem>
                  <SelectItem value="+992">🇹🇯 +992</SelectItem>
                  <SelectItem value="+993">🇹🇲 +993</SelectItem>
                  <SelectItem value="+994">🇦🇿 +994</SelectItem>
                  <SelectItem value="+995">🇬🇪 +995</SelectItem>
                  <SelectItem value="+996">🇰🇬 +996</SelectItem>
                  <SelectItem value="+998">🇺🇿 +998</SelectItem>
                </SelectContent>
              </Select>
              <input
                id="phoneNumber"
                type="tel"
                {...register("phoneNumber")}
                placeholder="Enter phone number"
                className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] flex-1 rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
              />
            </div>
            {errors.phoneNumber && (
              <span className="text-red-500 text-xs mt-1">
                {errors.phoneNumber.message}
              </span>
            )}
          </div>
        </div>

        {/* Street Address and City Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="streetAddress"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Street Address
            </label>
            <input
              id="streetAddress"
              type="text"
              {...register("streetAddress")}
              placeholder="Enter street address"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.streetAddress && (
              <span className="text-red-500 text-xs mt-1">
                {errors.streetAddress.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="city"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              City
            </label>
            <input
              id="city"
              type="text"
              {...register("city")}
              placeholder="Enter city"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.city && (
              <span className="text-red-500 text-xs mt-1">
                {errors.city.message}
              </span>
            )}
          </div>
        </div>

        {/* State/Region and Postal Code Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="stateRegion"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              State / Region
            </label>
            <input
              id="stateRegion"
              type="text"
              {...register("stateRegion")}
              placeholder="Enter state/region"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.stateRegion && (
              <span className="text-red-500 text-xs mt-1">
                {errors.stateRegion.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="postalCode"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Postal Code
            </label>
            <input
              id="postalCode"
              type="text"
              {...register("postalCode")}
              placeholder="Enter postal code"
              className="text-[#3F3F3F] text-sm font-light leading-[25.9px] h-[50px] rounded border bg-white px-[15px] py-3 border-solid border-[#D5E0F4] focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:border-transparent"
            />
            {errors.postalCode && (
              <span className="text-red-500 text-xs mt-1">
                {errors.postalCode.message}
              </span>
            )}
          </div>
        </div>

        {/* Country and Role Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-[5px]">
            <label
              htmlFor="country"
              className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
            >
              Country
            </label>
            <Select onValueChange={(value) => setValue("country", value)}>
              <SelectTrigger className="h-[50px] border-[#D5E0F4] focus:ring-[#0087FF]">
                <SelectValue placeholder="Select country" />
              </SelectTrigger>
              <SelectContent className="max-h-[200px]">
                <SelectItem value="af">🇦🇫 Afghanistan</SelectItem>
                <SelectItem value="al">🇦🇱 Albania</SelectItem>
                <SelectItem value="dz">🇩🇿 Algeria</SelectItem>
                <SelectItem value="ad">🇦🇩 Andorra</SelectItem>
                <SelectItem value="ao">🇦🇴 Angola</SelectItem>
                <SelectItem value="ar">🇦🇷 Argentina</SelectItem>
                <SelectItem value="am">🇦🇲 Armenia</SelectItem>
                <SelectItem value="au">🇦🇺 Australia</SelectItem>
                <SelectItem value="at">🇦🇹 Austria</SelectItem>
                <SelectItem value="az">🇦🇿 Azerbaijan</SelectItem>
                <SelectItem value="bh">🇧🇭 Bahrain</SelectItem>
                <SelectItem value="bd">🇧🇩 Bangladesh</SelectItem>
                <SelectItem value="by">🇧🇾 Belarus</SelectItem>
                <SelectItem value="be">🇧🇪 Belgium</SelectItem>
                <SelectItem value="bz">🇧🇿 Belize</SelectItem>
                <SelectItem value="bo">🇧🇴 Bolivia</SelectItem>
                <SelectItem value="ba">🇧🇦 Bosnia and Herzegovina</SelectItem>
                <SelectItem value="bw">🇧🇼 Botswana</SelectItem>
                <SelectItem value="br">🇧🇷 Brazil</SelectItem>
                <SelectItem value="bn">🇧🇳 Brunei</SelectItem>
                <SelectItem value="bg">🇧🇬 Bulgaria</SelectItem>
                <SelectItem value="bf">🇧🇫 Burkina Faso</SelectItem>
                <SelectItem value="kh">🇰🇭 Cambodia</SelectItem>
                <SelectItem value="cm">🇨🇲 Cameroon</SelectItem>
                <SelectItem value="ca">🇨🇦 Canada</SelectItem>
                <SelectItem value="cl">🇨🇱 Chile</SelectItem>
                <SelectItem value="cn">🇨🇳 China</SelectItem>
                <SelectItem value="co">🇨🇴 Colombia</SelectItem>
                <SelectItem value="cr">🇨🇷 Costa Rica</SelectItem>
                <SelectItem value="hr">🇭🇷 Croatia</SelectItem>
                <SelectItem value="cu">🇨🇺 Cuba</SelectItem>
                <SelectItem value="cy">🇨🇾 Cyprus</SelectItem>
                <SelectItem value="cz">🇨🇿 Czech Republic</SelectItem>
                <SelectItem value="dk">🇩🇰 Denmark</SelectItem>
                <SelectItem value="dj">🇩🇯 Djibouti</SelectItem>
                <SelectItem value="do">🇩🇴 Dominican Republic</SelectItem>
                <SelectItem value="ec">🇪🇨 Ecuador</SelectItem>
                <SelectItem value="eg">🇪🇬 Egypt</SelectItem>
                <SelectItem value="sv">🇸🇻 El Salvador</SelectItem>
                <SelectItem value="ee">🇪🇪 Estonia</SelectItem>
                <SelectItem value="et">🇪🇹 Ethiopia</SelectItem>
                <SelectItem value="fj">🇫🇯 Fiji</SelectItem>
                <SelectItem value="fi">🇫🇮 Finland</SelectItem>
                <SelectItem value="fr">🇫🇷 France</SelectItem>
                <SelectItem value="ga">🇬🇦 Gabon</SelectItem>
                <SelectItem value="gm">🇬🇲 Gambia</SelectItem>
                <SelectItem value="ge">🇬🇪 Georgia</SelectItem>
                <SelectItem value="de">🇩🇪 Germany</SelectItem>
                <SelectItem value="gh">🇬🇭 Ghana</SelectItem>
                <SelectItem value="gr">🇬🇷 Greece</SelectItem>
                <SelectItem value="gl">🇬🇱 Greenland</SelectItem>
                <SelectItem value="gt">🇬🇹 Guatemala</SelectItem>
                <SelectItem value="gn">🇬🇳 Guinea</SelectItem>
                <SelectItem value="gy">🇬🇾 Guyana</SelectItem>
                <SelectItem value="ht">🇭🇹 Haiti</SelectItem>
                <SelectItem value="hn">🇭🇳 Honduras</SelectItem>
                <SelectItem value="hk">🇭🇰 Hong Kong</SelectItem>
                <SelectItem value="hu">🇭🇺 Hungary</SelectItem>
                <SelectItem value="is">🇮🇸 Iceland</SelectItem>
                <SelectItem value="in">🇮🇳 India</SelectItem>
                <SelectItem value="id">🇮🇩 Indonesia</SelectItem>
                <SelectItem value="ir">🇮🇷 Iran</SelectItem>
                <SelectItem value="iq">🇮🇶 Iraq</SelectItem>
                <SelectItem value="ie">🇮🇪 Ireland</SelectItem>
                <SelectItem value="il">🇮🇱 Israel</SelectItem>
                <SelectItem value="it">🇮🇹 Italy</SelectItem>
                <SelectItem value="ci">🇨🇮 Ivory Coast</SelectItem>
                <SelectItem value="jm">🇯🇲 Jamaica</SelectItem>
                <SelectItem value="jp">🇯🇵 Japan</SelectItem>
                <SelectItem value="jo">🇯🇴 Jordan</SelectItem>
                <SelectItem value="kz">🇰🇿 Kazakhstan</SelectItem>
                <SelectItem value="ke">🇰🇪 Kenya</SelectItem>
                <SelectItem value="kw">🇰🇼 Kuwait</SelectItem>
                <SelectItem value="kg">🇰🇬 Kyrgyzstan</SelectItem>
                <SelectItem value="la">🇱🇦 Laos</SelectItem>
                <SelectItem value="lv">🇱🇻 Latvia</SelectItem>
                <SelectItem value="lb">🇱🇧 Lebanon</SelectItem>
                <SelectItem value="lr">🇱🇷 Liberia</SelectItem>
                <SelectItem value="ly">🇱🇾 Libya</SelectItem>
                <SelectItem value="li">🇱🇮 Liechtenstein</SelectItem>
                <SelectItem value="lt">🇱🇹 Lithuania</SelectItem>
                <SelectItem value="lu">🇱🇺 Luxembourg</SelectItem>
                <SelectItem value="mo">🇲🇴 Macao</SelectItem>
                <SelectItem value="mk">🇲🇰 Macedonia</SelectItem>
                <SelectItem value="mg">🇲🇬 Madagascar</SelectItem>
                <SelectItem value="mw">🇲🇼 Malawi</SelectItem>
                <SelectItem value="my">🇲🇾 Malaysia</SelectItem>
                <SelectItem value="mv">🇲🇻 Maldives</SelectItem>
                <SelectItem value="ml">🇲🇱 Mali</SelectItem>
                <SelectItem value="mt">🇲🇹 Malta</SelectItem>
                <SelectItem value="mr">🇲🇷 Mauritania</SelectItem>
                <SelectItem value="mu">🇲🇺 Mauritius</SelectItem>
                <SelectItem value="mx">🇲🇽 Mexico</SelectItem>
                <SelectItem value="md">🇲🇩 Moldova</SelectItem>
                <SelectItem value="mc">🇲🇨 Monaco</SelectItem>
                <SelectItem value="mn">🇲🇳 Mongolia</SelectItem>
                <SelectItem value="me">🇲🇪 Montenegro</SelectItem>
                <SelectItem value="ma">🇲🇦 Morocco</SelectItem>
                <SelectItem value="mz">🇲🇿 Mozambique</SelectItem>
                <SelectItem value="mm">🇲🇲 Myanmar</SelectItem>
                <SelectItem value="na">🇳🇦 Namibia</SelectItem>
                <SelectItem value="np">🇳🇵 Nepal</SelectItem>
                <SelectItem value="nl">🇳🇱 Netherlands</SelectItem>
                <SelectItem value="nz">🇳🇿 New Zealand</SelectItem>
                <SelectItem value="ni">🇳🇮 Nicaragua</SelectItem>
                <SelectItem value="ne">🇳🇪 Niger</SelectItem>
                <SelectItem value="ng">🇳🇬 Nigeria</SelectItem>
                <SelectItem value="kp">🇰🇵 North Korea</SelectItem>
                <SelectItem value="no">🇳🇴 Norway</SelectItem>
                <SelectItem value="om">🇴🇲 Oman</SelectItem>
                <SelectItem value="pk">🇵🇰 Pakistan</SelectItem>
                <SelectItem value="pa">🇵🇦 Panama</SelectItem>
                <SelectItem value="pg">🇵🇬 Papua New Guinea</SelectItem>
                <SelectItem value="py">🇵🇾 Paraguay</SelectItem>
                <SelectItem value="pe">🇵🇪 Peru</SelectItem>
                <SelectItem value="ph">🇵🇭 Philippines</SelectItem>
                <SelectItem value="pl">🇵🇱 Poland</SelectItem>
                <SelectItem value="pt">🇵🇹 Portugal</SelectItem>
                <SelectItem value="qa">🇶🇦 Qatar</SelectItem>
                <SelectItem value="ro">🇷🇴 Romania</SelectItem>
                <SelectItem value="ru">🇷🇺 Russia</SelectItem>
                <SelectItem value="rw">🇷🇼 Rwanda</SelectItem>
                <SelectItem value="sa">🇸🇦 Saudi Arabia</SelectItem>
                <SelectItem value="sn">🇸🇳 Senegal</SelectItem>
                <SelectItem value="rs">🇷🇸 Serbia</SelectItem>
                <SelectItem value="sc">🇸🇨 Seychelles</SelectItem>
                <SelectItem value="sl">🇸🇱 Sierra Leone</SelectItem>
                <SelectItem value="sg">🇸🇬 Singapore</SelectItem>
                <SelectItem value="sk">🇸🇰 Slovakia</SelectItem>
                <SelectItem value="si">🇸🇮 Slovenia</SelectItem>
                <SelectItem value="sb">🇸🇧 Solomon Islands</SelectItem>
                <SelectItem value="so">🇸🇴 Somalia</SelectItem>
                <SelectItem value="za">🇿🇦 South Africa</SelectItem>
                <SelectItem value="kr">🇰🇷 South Korea</SelectItem>
                <SelectItem value="ss">🇸🇸 South Sudan</SelectItem>
                <SelectItem value="es">🇪🇸 Spain</SelectItem>
                <SelectItem value="lk">🇱🇰 Sri Lanka</SelectItem>
                <SelectItem value="sd">🇸🇩 Sudan</SelectItem>
                <SelectItem value="sr">🇸🇷 Suriname</SelectItem>
                <SelectItem value="sz">🇸🇿 Swaziland</SelectItem>
                <SelectItem value="se">🇸🇪 Sweden</SelectItem>
                <SelectItem value="ch">🇨🇭 Switzerland</SelectItem>
                <SelectItem value="sy">🇸🇾 Syria</SelectItem>
                <SelectItem value="tw">🇹🇼 Taiwan</SelectItem>
                <SelectItem value="tj">🇹🇯 Tajikistan</SelectItem>
                <SelectItem value="tz">🇹🇿 Tanzania</SelectItem>
                <SelectItem value="th">🇹🇭 Thailand</SelectItem>
                <SelectItem value="tl">🇹🇱 Timor-Leste</SelectItem>
                <SelectItem value="tg">🇹🇬 Togo</SelectItem>
                <SelectItem value="to">🇹🇴 Tonga</SelectItem>
                <SelectItem value="tt">🇹🇹 Trinidad and Tobago</SelectItem>
                <SelectItem value="tn">🇹🇳 Tunisia</SelectItem>
                <SelectItem value="tr">🇹🇷 Turkey</SelectItem>
                <SelectItem value="tm">🇹🇲 Turkmenistan</SelectItem>
                <SelectItem value="ug">🇺🇬 Uganda</SelectItem>
                <SelectItem value="ua">🇺🇦 Ukraine</SelectItem>
                <SelectItem value="ae">🇦🇪 United Arab Emirates</SelectItem>
                <SelectItem value="gb">🇬🇧 United Kingdom</SelectItem>
                <SelectItem value="us">🇺🇸 United States</SelectItem>
                <SelectItem value="uy">🇺🇾 Uruguay</SelectItem>
                <SelectItem value="uz">🇺🇿 Uzbekistan</SelectItem>
                <SelectItem value="vu">🇻🇺 Vanuatu</SelectItem>
                <SelectItem value="ve">🇻🇪 Venezuela</SelectItem>
                <SelectItem value="vn">🇻🇳 Vietnam</SelectItem>
                <SelectItem value="ye">🇾🇪 Yemen</SelectItem>
                <SelectItem value="zm">🇿🇲 Zambia</SelectItem>
                <SelectItem value="zw">🇿🇼 Zimbabwe</SelectItem>
              </SelectContent>
            </Select>
            {errors.country && (
              <span className="text-red-500 text-xs mt-1">
                {errors.country.message}
              </span>
            )}
          </div>

          {/* Role Selection - Only show on admin platform */}
          {platform === "admin" && (
            <div className="flex flex-col gap-[5px]">
              <label
                htmlFor="role"
                className="text-[#242424] text-xs font-medium leading-[22.2px] capitalize"
              >
                User Role
              </label>
              <Select
                onValueChange={(value) =>
                  setValue("role" as any, value as UserRole)
                }
              >
                <SelectTrigger className="h-[50px] border-[#D5E0F4] focus:ring-[#0087FF]">
                  <SelectValue placeholder="Select your role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">
                    End User - Upload & Track Labels
                  </SelectItem>
                  <SelectItem value="reviewer">
                    Reviewer - Review Labels
                  </SelectItem>
                  <SelectItem value="admin">
                    Admin - System Management
                  </SelectItem>
                </SelectContent>
              </Select>
              {platform === "admin" && (errors as any).role && (
                <span className="text-red-500 text-xs mt-1">
                  {(errors as any).role.message}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Turnstile Captcha */}
        <TurnstileWidget
          name="turnstileToken"
          control={control}
          className="flex justify-center mt-5"
        />

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="text-white text-center text-sm font-medium capitalize mt-5 bg-[#0087FF] px-[25px] py-5 rounded-[5px] hover:bg-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Creating Account..." : "Sign Up"}
        </button>

        {/* Switch to Login */}
        <div className="flex items-center justify-center gap-[5px] mt-2">
          <span className="text-[#3F3F3F] text-center text-xs font-light leading-[22.2px]">
            Already have an account?
          </span>
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-[#0087FF] text-center text-xs font-medium leading-[22.2px] capitalize px-0 py-0.5 hover:text-[#0066CC] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0087FF] focus:ring-offset-2 rounded"
          >
            Login
          </button>
        </div>
      </form>
    </section>
  );
};
