import { requireAuth } from '@/lib/auth/session'

export default async function DashboardPage() {
  const session = await requireAuth()

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="bg-white shadow rounded-lg p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Welcome to your Dashboard
        </h1>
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
            <strong>Role:</strong> {session.user.role}
          </p>
        </div>
      </div>
    </div>
  )
}

