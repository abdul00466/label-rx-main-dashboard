/**
 * Security utilities for input validation and sanitization
 */

// Email validation regex (basic but secure)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Sanitize HTML to prevent XSS attacks
export const sanitizeHTML = (input: string): string => {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

// Validate email format
export const isValidEmail = (email: string): boolean => {
  return EMAIL_REGEX.test(email.trim());
};

// Validate name (no special characters, reasonable length)
export const isValidName = (name: string): boolean => {
  const trimmed = name.trim();
  return trimmed.length >= 2 && trimmed.length <= 100 && /^[a-zA-Z\s-']+$/.test(trimmed);
};

// Sanitize user input for database operations
export const sanitizeUserInput = (input: string): string => {
  return input.trim().replace(/[<>'"]/g, '');
};

// Validate role assignment permissions
export const canAssignRole = (currentUserRole: string, targetRole: string): boolean => {
  // Only admins can assign any role
  if (currentUserRole !== 'admin') return false;
  
  // Valid roles
  const validRoles = ['user', 'reviewer', 'admin'];
  return validRoles.includes(targetRole);
};

// Log security events (for audit trail)
export const logSecurityEvent = (event: string, details: Record<string, any> = {}) => {
  console.warn(`[SECURITY] ${event}`, {
    timestamp: new Date().toISOString(),
    ...details
  });
};

// Rate limiting helper (basic implementation)
const rateLimitMap = new Map<string, { count: number; lastRequest: number }>();

export const isRateLimited = (key: string, maxRequests = 5, windowMs = 60000): boolean => {
  const now = Date.now();
  const record = rateLimitMap.get(key) || { count: 0, lastRequest: 0 };
  
  // Reset count if window has passed
  if (now - record.lastRequest > windowMs) {
    record.count = 0;
  }
  
  record.count++;
  record.lastRequest = now;
  rateLimitMap.set(key, record);
  
  if (record.count > maxRequests) {
    logSecurityEvent('Rate limit exceeded', { key, count: record.count });
    return true;
  }
  
  return false;
};