import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireAuth } from '@/lib/auth/session'
import { z } from 'zod'

const createCommunitySchema = z.object({
  name: z.string().min(1, 'Community name is required'),
  description: z.string().optional(),
  location: z.string().optional(),
})

// GET /api/communities - Get all communities
export async function GET(request: NextRequest) {
  try {
    const communities = await prisma.community.findMany({
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
        _count: {
          select: {
            members: true,
            sessions: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json({ communities })
  } catch (error) {
    console.error('Error fetching communities:', error)
    return NextResponse.json(
      { error: 'Failed to fetch communities' },
      { status: 500 }
    )
  }
}

// POST /api/communities - Create a new community (Manager only)
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth()

    // Check if user is a manager or admin
    if (session.user.role !== 'MANAGER' && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only managers can create communities' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, description, location } = createCommunitySchema.parse(body)

    const community = await prisma.community.create({
      data: {
        name,
        description,
        location,
        managerId: session.user.id,
      },
      include: {
        manager: {
          select: {
            id: true,
            name: true,
            phoneNumber: true,
          },
        },
      },
    })

    return NextResponse.json({ community }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating community:', error)
    return NextResponse.json(
      { error: 'Failed to create community' },
      { status: 500 }
    )
  }
}

