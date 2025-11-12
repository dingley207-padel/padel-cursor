'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { OTPInput } from '@/components/ui/otp-input'
import { validatePhoneNumber } from '@/lib/utils/phone'
import { useState, Suspense } from 'react'

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const phoneNumber = searchParams.get('phone') || ''
  const [step, setStep] = useState<'otp' | 'complete'>('otp')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleVerifyOTP = async (code: string) => {
    setOtp(code)
    setError('')
    setLoading(true)

    if (!phoneNumber) {
      setError('Phone number is required')
      setLoading(false)
      return
    }

    const validation = validatePhoneNumber(phoneNumber)
    if (!validation.valid) {
      setError('Invalid phone number')
      setLoading(false)
      return
    }

    try {
      // Verify OTP and login
      const result = await signIn('credentials', {
        phoneNumber: validation.formatted,
        code: code,
        redirect: false,
      })

      if (result?.error) {
        setError('Invalid OTP code. Please try again.')
        setLoading(false)
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  if (!phoneNumber) {
    return (
      <div className="bg-white py-8 px-6 shadow rounded-lg">
        <h3 className="text-2xl font-bold text-center mb-6">
          Invalid Reset Link
        </h3>
        <p className="text-center text-gray-600 mb-4">
          Phone number is missing from the reset link.
        </p>
        <Button
          onClick={() => router.push('/forgot-password')}
          className="w-full"
        >
          Go to Forgot Password
        </Button>
      </div>
    )
  }

  return (
    <div className="bg-white py-8 px-6 shadow rounded-lg">
      <h3 className="text-2xl font-bold text-center mb-6">
        Reset Password
      </h3>

      {step === 'otp' ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 text-center mb-4">
            Enter the verification code sent to {phoneNumber}
          </p>
          <OTPInput
            onComplete={handleVerifyOTP}
            error={error}
          />
          <Button
            onClick={() => router.push('/forgot-password')}
            variant="outline"
            className="w-full mt-4"
            disabled={loading}
          >
            Request New Code
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-center text-green-600 mb-4">
            Password reset successful! Redirecting...
          </p>
        </div>
      )}
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="bg-white py-8 px-6 shadow rounded-lg">
        <h3 className="text-2xl font-bold text-center mb-6">
          Reset Password
        </h3>
        <p className="text-center text-gray-600">Loading...</p>
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  )
}

