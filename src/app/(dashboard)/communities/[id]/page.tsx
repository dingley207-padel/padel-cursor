import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { format } from 'date-fns'

export default async function CommunityDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const session = await requireAuth()

  const community = await prisma.community.findUnique({
    where: { id: params.id },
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
  })

  if (!community) {
    notFound()
  }

  // Get upcoming sessions for this community
  const upcomingSessions = await prisma.session.findMany({
    where: {
      communityId: community.id,
      status: 'ACTIVE',
      visibility: true,
      datetime: {
        gte: new Date(),
      },
    },
    include: {
      _count: {
        select: {
          bookings: true,
        },
      },
    },
    orderBy: {
      datetime: 'asc',
    },
    take: 10,
  })

  const isManager =
    community.managerId === session.user.id || session.user.role === 'ADMIN'

  return (
    <div className="px-4 py-6 sm:px-0 max-w-4xl mx-auto">
      <div className="mb-6">
        <a
          href="/dashboard/communities"
          className="text-blue-600 hover:text-blue-800 text-sm mb-4 inline-block"
        >
          ← Back to Communities
        </a>
        <h1 className="text-3xl font-bold text-gray-900">{community.name}</h1>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Community Info */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              About This Community
            </h2>
            {community.description ? (
              <p className="text-gray-700 mb-4">{community.description}</p>
            ) : (
              <p className="text-gray-500 italic">No description provided.</p>
            )}
            {community.location && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">📍 Location:</span> {community.location}
                </p>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white shadow rounded-lg p-4">
              <p className="text-sm text-gray-500 mb-1">Members</p>
              <p className="text-2xl font-bold text-gray-900">
                {community._count.members}
              </p>
            </div>
            <div className="bg-white shadow rounded-lg p-4">
              <p className="text-sm text-gray-500 mb-1">Total Sessions</p>
              <p className="text-2xl font-bold text-gray-900">
                {community._count.sessions}
              </p>
            </div>
          </div>

          {/* Upcoming Sessions */}
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">
                Upcoming Sessions
              </h2>
              {isManager && (
                <Link href="/dashboard/sessions/new">
                  <button className="text-sm text-blue-600 hover:text-blue-800">
                    + Create Session
                  </button>
                </Link>
              )}
            </div>
            {upcomingSessions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No upcoming sessions scheduled.
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((padelSession) => {
                  const availableSpots =
                    padelSession.maxPlayers - padelSession.bookedCount
                  const isFull = availableSpots === 0

                  return (
                    <Link
                      key={padelSession.id}
                      href={`/dashboard/sessions/${padelSession.id}`}
                      className="block border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            {padelSession.title}
                          </h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {format(new Date(padelSession.datetime), 'PPP p')}
                          </p>
                          {padelSession.location && (
                            <p className="text-xs text-gray-500 mt-1">
                              📍 {padelSession.location}
                            </p>
                          )}
                        </div>
                        <div className="text-right ml-4">
                          <span
                            className={`px-2 py-1 rounded text-xs font-semibold ${
                              isFull
                                ? 'bg-red-100 text-red-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {isFull ? 'Full' : `${availableSpots} spots`}
                          </span>
                          {padelSession.price > 0 && (
                            <p className="text-sm font-semibold text-gray-900 mt-1">
                              ${padelSession.price.toFixed(2)}
                            </p>
                          )}
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="md:col-span-1">
          <div className="bg-white shadow rounded-lg p-6 sticky top-6">
            <h3 className="font-semibold text-gray-900 mb-4">Community Info</h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-500">Manager</p>
                <p className="font-medium text-gray-900">
                  {community.manager.name || community.manager.phoneNumber}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Created</p>
                <p className="font-medium text-gray-900">
                  {format(new Date(community.createdAt), 'PPP')}
                </p>
              </div>
            </div>

            {isManager && (
              <div className="mt-6 pt-6 border-t">
                <Link href="/dashboard/sessions/new">
                  <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Create Session
                  </button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

