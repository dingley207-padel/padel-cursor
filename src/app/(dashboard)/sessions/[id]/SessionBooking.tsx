'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { loadStripe } from '@stripe/stripe-js'
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js'

// Initialize Stripe
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
)

interface SessionBookingProps {
  sessionId: string
  price: number
  availableSpots: number
}

function CheckoutForm({ sessionId, price }: { sessionId: string; price: number }) {
  const stripe = useStripe()
  const elements = useElements()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!stripe || !elements) {
      return
    }

    setLoading(true)

    try {
      // For free sessions, create booking directly
      if (price === 0) {
        const response = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to create booking')
        }

        router.push('/dashboard/bookings')
        router.refresh()
        return
      }

      // For paid sessions, create payment intent first
      const { error: submitError } = await elements.submit()
      if (submitError) {
        setError(submitError.message || 'Payment form error')
        setLoading(false)
        return
      }

      // Create payment intent
      const paymentIntentResponse = await fetch('/api/bookings/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      })

      const { clientSecret, paymentIntentId, error: intentError } =
        await paymentIntentResponse.json()

      if (intentError || !clientSecret) {
        throw new Error(intentError || 'Failed to create payment intent')
      }

      // Confirm payment
      const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/dashboard/bookings?success=true`,
        },
        redirect: 'if_required',
      })

      if (confirmError) {
        setError(confirmError.message || 'Payment failed')
        setLoading(false)
      } else if (paymentIntent && paymentIntent.status === 'succeeded') {
        // Payment succeeded, create booking with payment intent ID
        const bookingResponse = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId,
            paymentIntentId: paymentIntent.id,
          }),
        })

        const bookingData = await bookingResponse.json()

        if (!bookingResponse.ok) {
          throw new Error(bookingData.error || 'Failed to create booking')
        }

        router.push('/dashboard/bookings?success=true')
        router.refresh()
      } else {
        // Payment might be processing, wait a moment and check
        setError('Payment is processing. Please check your bookings page.')
        setLoading(false)
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
      setLoading(false)
    }
  }

  if (price === 0) {
    return (
      <form onSubmit={handleSubmit}>
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Booking...' : 'Book Free Session'}
        </Button>
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <PaymentElement />

      <Button type="submit" disabled={loading || !stripe} className="w-full">
        {loading ? 'Processing...' : `Pay $${price.toFixed(2)} & Book`}
      </Button>
    </form>
  )
}

export default function SessionBooking({
  sessionId,
  price,
  availableSpots,
}: SessionBookingProps) {
  if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY && price > 0) {
    return (
      <div className="text-center text-red-600 py-4">
        Stripe is not configured. Please set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
      </div>
    )
  }

  if (price > 0) {
    return (
      <Elements
        stripe={stripePromise}
        options={{
          mode: 'payment',
          amount: Math.round(price * 100),
          currency: 'usd',
        }}
      >
        <CheckoutForm sessionId={sessionId} price={price} />
      </Elements>
    )
  }

  return <CheckoutForm sessionId={sessionId} price={price} />
}

