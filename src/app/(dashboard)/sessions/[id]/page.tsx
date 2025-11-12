import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import { notFound } from 'next/navigation'
import { format } from 'date-fns'
import SessionBooking from './SessionBooking'

export default async function SessionDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await requireAuth()

  const padelSession = await prisma.session.findUnique({
    where: { id: params.id },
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
      bookings: {
        where: {
          userId: session.user.id,
        },
        select: {
          id: true,
          status: true,
        },
      },
      _count: {
        select: {
          bookings: true,
        },
      },
    },
  })

  if (!padelSession) {
    notFound()
  }

  const availableSpots = padelSession.maxPlayers - padelSession.bookedCount
  const isFull = availableSpots === 0
  const isPast = new Date(padelSession.datetime) < new Date()
  const userHasBooking = padelSession.bookings.length > 0
  const isManager = padelSession.managerId === session.user.id || session.user.role === 'ADMIN'

  return (
    <div className="px-4 py-6 sm:px-0 max-w-4xl mx-auto">
      <div className="mb-6">
        <a
          href="/dashboard/sessions"
          className="text-blue-600 hover:text-blue-800 text-sm mb-4 inline-block"
        >
          ← Back to Sessions
        </a>
        <h1 className="text-3xl font-bold text-gray-900">{padelSession.title}</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Session Details */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Session Details</h2>
            <div className="space-y-3">
              {padelSession.description && (
                <p className="text-gray-700">{padelSession.description}</p>
              )}
              <div className="space-y-2 text-sm">
                <p className="flex items-center text-gray-600">
                  <span className="font-medium mr-2">📅 Date & Time:</span>
                  {format(new Date(padelSession.datetime), 'PPP p')}
                  {isPast && (
                    <span className="ml-2 px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                      Past
                    </span>
                  )}
                </p>
                {padelSession.location && (
                  <p className="flex items-center text-gray-600">
                    <span className="font-medium mr-2">📍 Location:</span>
                    {padelSession.location}
                  </p>
                )}
                <p className="flex items-center text-gray-600">
                  <span className="font-medium mr-2">🏢 Community:</span>
                  <a
                    href={`/dashboard/communities/${padelSession.community.id}`}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {padelSession.community.name}
                  </a>
                </p>
                <p className="flex items-center text-gray-600">
                  <span className="font-medium mr-2">👤 Manager:</span>
                  {padelSession.manager.name || padelSession.manager.phoneNumber}
                </p>
              </div>
            </div>
          </div>

          {/* Booking Status */}
          {userHasBooking && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-medium">
                ✓ You have a booking for this session
              </p>
              <p className="text-sm text-green-700 mt-1">
                Status: {padelSession.bookings[0].status}
              </p>
            </div>
          )}
        </div>

        {/* Booking Card */}
        <div className="md:col-span-1">
          <div className="bg-white shadow rounded-lg p-6 sticky top-6">
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-2xl font-bold text-gray-900">
                  {padelSession.price > 0
                    ? `$${padelSession.price.toFixed(2)}`
                    : 'Free'}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    isFull
                      ? 'bg-red-100 text-red-800'
                      : isPast
                      ? 'bg-gray-100 text-gray-800'
                      : 'bg-green-100 text-green-800'
                  }`}
                >
                  {isPast
                    ? 'Past'
                    : isFull
                    ? 'Full'
                    : `${availableSpots} spots left`}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                {padelSession.bookedCount}/{padelSession.maxPlayers} players booked
              </p>
            </div>

            {isPast ? (
              <div className="text-center text-gray-500 py-4">
                This session has already passed
              </div>
            ) : userHasBooking ? (
              <div className="text-center text-green-600 py-4">
                You're already booked!
              </div>
            ) : isFull ? (
              <div className="text-center text-red-600 py-4">
                This session is full
              </div>
            ) : isManager ? (
              <div className="text-center text-gray-500 py-4">
                You manage this session
              </div>
            ) : (
              <SessionBooking
                sessionId={padelSession.id}
                price={padelSession.price}
                availableSpots={availableSpots}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

