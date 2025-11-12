import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { format } from 'date-fns'

export default async function SessionsPage() {
  const session = await requireAuth()

  const sessions = await prisma.session.findMany({
    where: {
      status: 'ACTIVE',
      visibility: true,
      datetime: {
        gte: new Date(),
      },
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
          name: true,
          phoneNumber: true,
        },
      },
    },
    orderBy: {
      datetime: 'asc',
    },
    take: 50,
  })

  const canCreateSession =
    session.user.role === 'MANAGER' || session.user.role === 'ADMIN'

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Available Sessions</h1>
        {canCreateSession && (
          <Link href="/dashboard/sessions/new">
            <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Create Session
            </button>
          </Link>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-gray-600 mb-4">No available sessions.</p>
          {canCreateSession && (
            <Link href="/dashboard/sessions/new">
              <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                Create the first session
              </button>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((padelSession) => {
            const availableSpots = padelSession.maxPlayers - padelSession.bookedCount
            const isFull = availableSpots === 0

            return (
              <Link
                key={padelSession.id}
                href={`/dashboard/sessions/${padelSession.id}`}
                className="block bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900 mb-2">
                      {padelSession.title}
                    </h2>
                    {padelSession.description && (
                      <p className="text-gray-600 mb-3 line-clamp-2">
                        {padelSession.description}
                      </p>
                    )}
                    <div className="space-y-1 text-sm text-gray-600">
                      <p>
                        📅 {format(new Date(padelSession.datetime), 'PPP p')}
                      </p>
                      {padelSession.location && (
                        <p>📍 {padelSession.location}</p>
                      )}
                      <p>🏢 {padelSession.community.name}</p>
                      {padelSession.price > 0 ? (
                        <p className="font-semibold text-green-600">
                          ${padelSession.price.toFixed(2)}
                        </p>
                      ) : (
                        <p className="font-semibold text-blue-600">Free</p>
                      )}
                    </div>
                  </div>
                  <div className="ml-4 text-right">
                    <div
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        isFull
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {isFull ? 'Full' : `${availableSpots} spots left`}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {padelSession.bookedCount}/{padelSession.maxPlayers} booked
                    </p>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

