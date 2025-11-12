import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/db/prisma'
import { verifyOTP } from '@/lib/twilio/verify'
import { validatePhoneNumber } from '@/lib/utils/phone'
import { rateLimit } from '@/lib/api/rate-limit'

const registerSchema = z.object({
  phoneNumber: z.string().min(1, 'Phone number is required'),
  code: z.string().length(6, 'OTP code must be 6 digits'),
  name: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phoneNumber, code, name } = registerSchema.parse(body)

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
    const limit = rateLimit(`register:${formattedPhone}:${ip}`, 3, 15 * 60 * 1000)

    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: 'Too many registration attempts. Please try again later.',
          resetTime: limit.resetTime,
        },
        { status: 429 }
      )
    }

    // Verify OTP first
    const otpVerification = await verifyOTP(formattedPhone, code)
    if (!otpVerification.valid) {
      return NextResponse.json(
        { error: 'Invalid OTP code. Please verify your phone number.' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { phoneNumber: formattedPhone },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists. Please login instead.' },
        { status: 409 }
      )
    }

    // Create new user
    const user = await prisma.user.create({
      data: {
        phoneNumber: formattedPhone,
        name: name || null,
        phoneVerified: true,
        phoneVerifiedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        name: user.name,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error in register:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

