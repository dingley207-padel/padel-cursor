import { requireAuth } from '@/lib/auth/session'
import { prisma } from '@/lib/db/prisma'
import { format } from 'date-fns'
import Link from 'next/link'

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: { success?: string }
}) {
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

  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">My Bookings</h1>

      {searchParams?.success === 'true' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <p className="text-green-800 font-medium">
            ✓ Booking confirmed successfully!
          </p>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-gray-600 mb-4">You haven't made any bookings yet.</p>
          <Link href="/dashboard/sessions">
            <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Browse Available Sessions
            </button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isPast = new Date(booking.session.datetime) < new Date()
            const statusColors = {
              PENDING: 'bg-yellow-100 text-yellow-800',
              CONFIRMED: 'bg-green-100 text-green-800',
              CANCELLED: 'bg-red-100 text-red-800',
              REFUNDED: 'bg-gray-100 text-gray-800',
            }

            return (
              <div
                key={booking.id}
                className="bg-white shadow rounded-lg p-6"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <Link
                      href={`/dashboard/sessions/${booking.session.id}`}
                      className="text-xl font-bold text-gray-900 hover:text-blue-600"
                    >
                      {booking.session.title}
                    </Link>
                    {booking.session.description && (
                      <p className="text-gray-600 mt-2 line-clamp-2">
                        {booking.session.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      statusColors[booking.status] || statusColors.PENDING
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>

                <div className="space-y-2 text-sm text-gray-600 mb-4">
                  <p>
                    📅 {format(new Date(booking.session.datetime), 'PPP p')}
                    {isPast && (
                      <span className="ml-2 text-gray-400">(Past)</span>
                    )}
                  </p>
                  {booking.session.location && (
                    <p>📍 {booking.session.location}</p>
                  )}
                  <p>🏢 {booking.session.community.name}</p>
                  {booking.session.price > 0 && (
                    <p className="font-semibold text-green-600">
                      ${booking.session.price.toFixed(2)}
                      {booking.payment && (
                        <span className="ml-2 text-xs text-gray-500">
                          ({booking.payment.status})
                        </span>
                      )}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t">
                  <p className="text-xs text-gray-500">
                    Booked on {format(new Date(booking.createdAt), 'PPP p')}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

