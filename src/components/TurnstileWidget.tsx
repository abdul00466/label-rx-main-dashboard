import { Turnstile } from "@marsidev/react-turnstile";
import { useController, Control } from "react-hook-form";
import { isStaging } from "@/utils/platform";

// Replace with your actual Turnstile Site Key from Cloudflare Dashboard
const TURNSTILE_SITE_KEY = "0x4AAAAAAB0SLsBzdpt5gbtF"; // This is the actual site key

interface TurnstileWidgetProps {
  name: string;
  control: Control<any>;
  className?: string;
}

export const TurnstileWidget = ({
  name,
  control,
  className,
}: TurnstileWidgetProps) => {
  const {
    field: { onChange, value },
    fieldState: { error },
  } = useController({
    name,
    control,
  });

  const staging = isStaging();

  // In staging, auto-set a dummy token and show placeholder
  if (staging) {
    // Set a dummy token immediately for staging
    if (!value) {
      onChange("staging-bypass-token");
    }

    return (
      <div className={className}>
        <div className="flex items-center justify-center p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="text-center">
            <div className="text-sm text-yellow-800 font-medium mb-1">
              Development Mode
            </div>
            <div className="text-xs text-yellow-600">
              Security verification disabled for staging
            </div>
          </div>
        </div>
        {error && (
          <p className="text-sm text-destructive mt-1">{error.message}</p>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <Turnstile
        siteKey={TURNSTILE_SITE_KEY}
        onSuccess={onChange}
        onError={() => onChange("")}
        onExpire={() => onChange("")}
      />
      {error && (
        <p className="text-sm text-destructive mt-1">{error.message}</p>
      )}
    </div>
  );
};
