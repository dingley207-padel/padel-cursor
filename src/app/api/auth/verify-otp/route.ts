import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { verifyOTP } from '@/lib/twilio/verify'
import { validatePhoneNumber } from '@/lib/utils/phone'
import { rateLimit } from '@/lib/api/rate-limit'

const verifyOTPSchema = z.object({
  phoneNumber: z.string().min(1, 'Phone number is required'),
  code: z.string().length(6, 'OTP code must be 6 digits'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber, code } = verifyOTPSchema.parse(body)

    // Validate phone number
    const validation = validatePhoneNumber(phoneNumber)
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || 'Invalid phone number' },
        { status: 400 }
      )
    }

    const formattedPhone = validation.formatted!

    // Rate limiting for verification attempts
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const limit = rateLimit(`verify-otp:${formattedPhone}:${ip}`, 5, 15 * 60 * 1000) // 5 attempts per 15 minutes

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: 'Too many verification attempts. Please request a new OTP.',
          resetTime: limit.resetTime,
        },
        { status: 429 }
      )
    }

    // Verify OTP
    const result = await verifyOTP(formattedPhone, code)

    if (!result.success) {
      return NextResponse.json(
        { error: result.message || 'Failed to verify OTP' },
        { status: 500 }
      )
    }

    if (!result.valid) {
      return NextResponse.json(
        { error: 'Invalid OTP code', remaining: limit.remaining },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      valid: true,
      message: 'OTP verified successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error in verify-otp:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

