import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default async function CommunitiesPage() {
  const session = await requireAuth()

  const communities = await prisma.community.findMany({
    include: {
      manager: {
        select: {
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

  const canCreateCommunity =
    session.user.role === 'MANAGER' || session.user.role === 'ADMIN'

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Communities</h1>
        {canCreateCommunity && (
          <Link href="/dashboard/communities/new">
            <Button>Create Community</Button>
          </Link>
        )}
      </div>

      {communities.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-gray-600 mb-4">No communities yet.</p>
          {canCreateCommunity && (
            <Link href="/dashboard/communities/new">
              <Button>Create the first community</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {communities.map((community) => (
            <Link
              key={community.id}
              href={`/dashboard/communities/${community.id}`}
              className="bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
            >
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {community.name}
              </h2>
              {community.description && (
                <p className="text-gray-600 mb-4 line-clamp-2">
                  {community.description}
                </p>
              )}
              {community.location && (
                <p className="text-sm text-gray-500 mb-4">
                  📍 {community.location}
                </p>
              )}
              <div className="flex justify-between text-sm text-gray-500">
                <span>{community._count.members} members</span>
                <span>{community._count.sessions} sessions</span>
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-gray-400">
                  Manager: {community.manager.name || community.manager.phoneNumber}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

