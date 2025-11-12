import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/session'
import { signOut } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="text-xl font-bold text-gray-900">
                Dashboard
              </Link>
              <div className="hidden md:flex items-center gap-4">
                <Link
                  href="/dashboard/sessions"
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Sessions
                </Link>
                <Link
                  href="/dashboard/communities"
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Communities
                </Link>
                <Link
                  href="/dashboard/bookings"
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  My Bookings
                </Link>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-700">
                {session.user.phoneNumber}
              </span>
              <form
                action={async () => {
                  'use server'
                  await signOut({ redirectTo: '/' })
                }}
              >
                <Button type="submit" variant="outline" size="sm">
                  Sign Out
                </Button>
              </form>
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  )
}

