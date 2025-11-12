/**
 * Sanitize user input to prevent XSS attacks
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim()
}

/**
 * Sanitize phone number input
 */
export function sanitizePhoneNumber(phoneNumber: string): string {
  // Remove all non-digit characters except + at the start
  return phoneNumber.replace(/[^\d+]/g, '').replace(/^\+?/, '+')
}

/**
 * Validate and sanitize name input
 */
export function sanitizeName(name: string): string {
  return sanitizeInput(name)
    .replace(/[^a-zA-Z\s'-]/g, '') // Only allow letters, spaces, hyphens, and apostrophes
    .substring(0, 100) // Limit length
}

