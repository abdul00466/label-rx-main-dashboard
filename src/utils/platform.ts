export type Platform = "user" | "admin" | "reviewer";

export const getCurrentPlatform = (): Platform => {
  // Detect platform by path for sandbox/dev environments
  const path = window.location.pathname;
  if (path.startsWith("/rxadmin") || path.startsWith("/admin")) {
    return "admin";
  }
  if (
    path.startsWith("/rxreviewer") ||
    path.startsWith("/reviewer") ||
    path.startsWith("/report-")
  ) {
    return "reviewer";
  }

  // Domain-based detection for production
  const hostname = window.location.hostname;
  if (hostname.includes("admin")) {
    return "admin";
  }
  if (hostname.includes("reviewer")) {
    return "reviewer";
  }

  // Default to user platform
  return "user";
};

export const isStaging = (): boolean => {
  const hostname = window.location.hostname;
  return (
    hostname.startsWith("preview--") ||
    hostname.includes("lovable.app") ||
    hostname === "localhost" ||
    hostname.startsWith("ec2-")
  );
};

export const isProduction = (): boolean => !isStaging();

export const isUserPlatform = (): boolean => getCurrentPlatform() === "user";
export const isAdminPlatform = (): boolean => getCurrentPlatform() === "admin";
export const isReviewerPlatform = (): boolean =>
  getCurrentPlatform() === "reviewer";
