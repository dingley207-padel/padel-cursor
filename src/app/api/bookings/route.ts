import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireAuth } from '@/lib/auth/session'
import { getStripeClient, PLATFORM_FEE_PERCENT } from '@/lib/stripe/client'
import { z } from 'zod'

const createBookingSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  paymentIntentId: z.string().optional(), // For confirmed Stripe Payment Intent
})

// GET /api/bookings - Get user's bookings
export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth()

    const bookings = await prisma.booking.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        session: {
          include: {
            community: {
              select: {
                id: true,
                name: true,
                location: true,
              },
            },
            manager: {
              select: {
                id: true,
                name: true,
                phoneNumber: true,
              },
            },
          },
        },
        payment: {
          select: {
            id: true,
            amount: true,
            status: true,
            stripePaymentId: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json({ bookings })
  } catch (error) {
    console.error('Error fetching bookings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    )
  }
}

// POST /api/bookings - Create a booking with atomic seat allocation
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth()
    const body = await request.json()
    const { sessionId, paymentIntentId } = createBookingSchema.parse(body)

    // Use a transaction to ensure atomic seat allocation
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if session exists and is available
      const padelSession = await tx.session.findUnique({
        where: { id: sessionId },
        include: {
          community: true,
        },
      })

      if (!padelSession) {
        throw new Error('Session not found')
      }

      if (padelSession.status !== 'ACTIVE') {
        throw new Error('Session is not available for booking')
      }

      if (padelSession.datetime < new Date()) {
        throw new Error('Cannot book past sessions')
      }

      // 2. Check if user already has a booking
      const existingBooking = await tx.booking.findUnique({
        where: {
          sessionId_userId: {
            sessionId,
            userId: session.user.id,
          },
        },
      })

      if (existingBooking) {
        throw new Error('You already have a booking for this session')
      }

      // 3. Check availability and atomically increment booked count
      const updatedSession = await tx.session.update({
        where: {
          id: sessionId,
          bookedCount: {
            lt: padelSession.maxPlayers, // Only update if not full
          },
        },
        data: {
          bookedCount: {
            increment: 1,
          },
          status: padelSession.bookedCount + 1 >= padelSession.maxPlayers
            ? 'FULL'
            : 'ACTIVE',
        },
      })

      if (!updatedSession) {
        throw new Error('Session is full')
      }

      // 4. Create booking
      const booking = await tx.booking.create({
        data: {
          sessionId,
          userId: session.user.id,
          status: 'PENDING',
        },
      })

      // 5. Process payment if session has a price
      let payment = null
      if (padelSession.price > 0 && paymentIntentId) {
        // Verify payment intent was successful
        const stripe = getStripeClient()
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)

        if (paymentIntent.status !== 'succeeded') {
          throw new Error('Payment not completed')
        }

        // Verify payment intent metadata matches
        if (
          paymentIntent.metadata.sessionId !== sessionId ||
          paymentIntent.metadata.userId !== session.user.id
        ) {
          throw new Error('Payment intent mismatch')
        }

        const platformFee = (padelSession.price * PLATFORM_FEE_PERCENT) / 100
        const totalAmount = padelSession.price

        // Create payment record
        payment = await tx.payment.create({
          data: {
            bookingId: booking.id,
            userId: session.user.id,
            amount: totalAmount,
            platformFee,
            stripePaymentId: paymentIntent.id,
            status: 'COMPLETED',
          },
        })

        // Update booking status
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: 'CONFIRMED' },
        })
      } else if (padelSession.price === 0) {
        // Free session - auto-confirm
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: 'CONFIRMED' },
        })
      } else if (padelSession.price > 0 && !paymentIntentId) {
        // Paid session but no payment - booking stays PENDING
        // This shouldn't happen in normal flow, but handle gracefully
      }

      return {
        booking: await tx.booking.findUnique({
          where: { id: booking.id },
          include: {
            session: {
              include: {
                community: true,
              },
            },
            payment: true,
          },
        }),
      }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating booking:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create booking' },
      { status: 400 }
    )
  }
}

