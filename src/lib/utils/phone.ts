import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js'

export function validatePhoneNumber(phoneNumber: string): {
  valid: boolean
  formatted?: string
  error?: string
} {
  try {
    if (!isValidPhoneNumber(phoneNumber)) {
      return {
        valid: false,
        error: 'Invalid phone number format',
      }
    }

    const parsed = parsePhoneNumber(phoneNumber)
    return {
      valid: true,
      formatted: parsed.format('E.164'),
    }
  } catch (error) {
    return {
      valid: false,
      error: 'Invalid phone number',
    }
  }
}

