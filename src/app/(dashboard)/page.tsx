import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default async function DashboardPage() {
  const session = await requireAuth()

  // Get user stats
  const [bookingsCount, communitiesCount, sessionsCount] = await Promise.all([
    prisma.booking.count({
      where: { userId: session.user.id },
    }),
    prisma.community.count({
      where: { managerId: session.user.id },
    }),
    prisma.session.count({
      where: {
        managerId: session.user.id,
        datetime: { gte: new Date() },
      },
    }),
  ])

  const canCreateSession =
    session.user.role === 'MANAGER' || session.user.role === 'ADMIN'

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back{session.user.name ? `, ${session.user.name}` : ''}!
        </h1>
        <p className="text-gray-600">
          Manage your padel sessions and communities
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Link
          href="/dashboard/bookings"
          className="bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
        >
          <h3 className="text-sm font-medium text-gray-500 mb-2">
            My Bookings
          </h3>
          <p className="text-3xl font-bold text-gray-900">{bookingsCount}</p>
        </Link>

        {canCreateSession && (
          <>
            <Link
              href="/dashboard/communities"
              className="bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
            >
              <h3 className="text-sm font-medium text-gray-500 mb-2">
                My Communities
              </h3>
              <p className="text-3xl font-bold text-gray-900">
                {communitiesCount}
              </p>
            </Link>

            <Link
              href="/dashboard/sessions"
              className="bg-white shadow rounded-lg p-6 hover:shadow-lg transition-shadow"
            >
              <h3 className="text-sm font-medium text-gray-500 mb-2">
                Upcoming Sessions
              </h3>
              <p className="text-3xl font-bold text-gray-900">
                {sessionsCount}
              </p>
            </Link>
          </>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-4">
          <Link href="/dashboard/sessions">
            <Button>Browse Sessions</Button>
          </Link>
          <Link href="/dashboard/communities">
            <Button variant="outline">View Communities</Button>
          </Link>
          <Link href="/dashboard/bookings">
            <Button variant="outline">My Bookings</Button>
          </Link>
          {canCreateSession && (
            <>
              <Link href="/dashboard/sessions/new">
                <Button variant="outline">Create Session</Button>
              </Link>
              <Link href="/dashboard/communities/new">
                <Button variant="outline">Create Community</Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* User Info */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Account Info</h2>
        <div className="space-y-2">
          <p className="text-gray-600">
            <strong>Phone Number:</strong> {session.user.phoneNumber}
          </p>
          {session.user.name && (
            <p className="text-gray-600">
              <strong>Name:</strong> {session.user.name}
            </p>
          )}
          <p className="text-gray-600">
            <strong>Role:</strong>{' '}
            <span className="capitalize">{session.user.role.toLowerCase()}</span>
          </p>
        </div>
      </div>
    </div>
  )
}

