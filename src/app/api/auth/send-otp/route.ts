import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { sendOTP } from '@/lib/twilio/verify'
import { validatePhoneNumber } from '@/lib/utils/phone'
import { rateLimit } from '@/lib/api/rate-limit'

const sendOTPSchema = z.object({
  phoneNumber: z.string().min(1, 'Phone number is required'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber } = sendOTPSchema.parse(body)

    // Validate phone number
    const validation = validatePhoneNumber(phoneNumber)
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || 'Invalid phone number' },
        { status: 400 }
      )
    }

    const formattedPhone = validation.formatted!

    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const limit = rateLimit(`send-otp:${formattedPhone}:${ip}`, 3, 15 * 60 * 1000) // 3 requests per 15 minutes

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: 'Too many requests. Please try again later.',
          resetTime: limit.resetTime,
        },
        { status: 429 }
      )
    }

    // Send OTP
    const result = await sendOTP(formattedPhone)

    if (!result.success) {
      return NextResponse.json(
        { error: result.message || 'Failed to send OTP' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      remaining: limit.remaining,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error in send-otp:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

