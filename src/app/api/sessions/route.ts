import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireAuth } from '@/lib/auth/session'
import { z } from 'zod'

const createSessionSchema = z.object({
  communityId: z.string().min(1, 'Community ID is required'),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  datetime: z.string().datetime(),
  location: z.string().optional(),
  price: z.number().min(0).default(0),
  maxPlayers: z.number().int().min(1),
  visibility: z.boolean().default(true),
})

// GET /api/sessions - Get available sessions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const communityId = searchParams.get('communityId')
    const status = searchParams.get('status') || 'ACTIVE'

    const where: any = {
      status: status as any,
      visibility: true,
      datetime: {
        gte: new Date(), // Only future sessions
      },
    }

    if (communityId) {
      where.communityId = communityId
    }

    const sessions = await prisma.session.findMany({
      where,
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
        _count: {
          select: {
            bookings: true,
          },
        },
      },
      orderBy: {
        datetime: 'asc',
      },
    })

    // Calculate available spots
    const sessionsWithAvailability = sessions.map((session) => ({
      ...session,
      availableSpots: session.maxPlayers - session.bookedCount,
    }))

    return NextResponse.json({ sessions: sessionsWithAvailability })
  } catch (error) {
    console.error('Error fetching sessions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    )
  }
}

// POST /api/sessions - Create a new session (Manager only)
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth()

    // Check if user is a manager or admin
    if (session.user.role !== 'MANAGER' && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only managers can create sessions' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const data = createSessionSchema.parse(body)

    // Verify community exists and user is the manager
    const community = await prisma.community.findUnique({
      where: { id: data.communityId },
    })

    if (!community) {
      return NextResponse.json(
        { error: 'Community not found' },
        { status: 404 }
      )
    }

    if (community.managerId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'You can only create sessions for your own communities' },
        { status: 403 }
      )
    }

    const newSession = await prisma.session.create({
      data: {
        ...data,
        datetime: new Date(data.datetime),
        managerId: session.user.id,
        status: 'ACTIVE',
      },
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
    })

    return NextResponse.json(
      {
        session: {
          ...newSession,
          availableSpots: newSession.maxPlayers - newSession.bookedCount,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating session:', error)
    return NextResponse.json(
      { error: 'Failed to create session' },
      { status: 500 }
    )
  }
}

