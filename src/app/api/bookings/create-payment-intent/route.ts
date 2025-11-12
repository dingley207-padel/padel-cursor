import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import { getStripeClient, PLATFORM_FEE_PERCENT } from '@/lib/stripe/client'
import { z } from 'zod'

const createPaymentIntentSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
})

// POST /api/bookings/create-payment-intent - Create Stripe payment intent
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth()
    const body = await request.json()
    const { sessionId } = createPaymentIntentSchema.parse(body)

    // Verify session exists and is available
    const padelSession = await prisma.session.findUnique({
      where: { id: sessionId },
    })

    if (!padelSession) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      )
    }

    if (padelSession.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Session is not available for booking' },
        { status: 400 }
      )
    }

    if (padelSession.datetime < new Date()) {
      return NextResponse.json(
        { error: 'Cannot book past sessions' },
        { status: 400 }
      )
    }

    if (padelSession.bookedCount >= padelSession.maxPlayers) {
      return NextResponse.json(
        { error: 'Session is full' },
        { status: 400 }
      )
    }

    // Check if user already has a booking
    const existingBooking = await prisma.booking.findUnique({
      where: {
        sessionId_userId: {
          sessionId,
          userId: session.user.id,
        },
      },
    })

    if (existingBooking) {
      return NextResponse.json(
        { error: 'You already have a booking for this session' },
        { status: 400 }
      )
    }

    // Create payment intent
    const stripe = getStripeClient()
    const amount = Math.round(padelSession.price * 100) // Convert to cents

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      metadata: {
        sessionId: padelSession.id,
        userId: session.user.id,
        communityId: padelSession.communityId,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating payment intent:', error)
    return NextResponse.json(
      { error: 'Failed to create payment intent' },
      { status: 500 }
    )
  }
}

