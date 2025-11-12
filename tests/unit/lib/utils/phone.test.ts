import { validatePhoneNumber } from '@/lib/utils/phone'

describe('Phone Number Validation', () => {
  it('validates correct phone number', () => {
    const result = validatePhoneNumber('+1234567890')
    expect(result.valid).toBe(true)
    expect(result.formatted).toBeDefined()
  })

  it('rejects invalid phone number', () => {
    const result = validatePhoneNumber('123')
    expect(result.valid).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('formats phone number correctly', () => {
    const result = validatePhoneNumber('+1 (234) 567-8900')
    expect(result.valid).toBe(true)
    expect(result.formatted).toMatch(/^\+/)
  })
})

