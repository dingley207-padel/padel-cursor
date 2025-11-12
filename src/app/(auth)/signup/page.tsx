'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { OTPInput } from '@/components/ui/otp-input'
import { validatePhoneNumber } from '@/lib/utils/phone'

export default function SignupPage() {
  const router = useRouter()
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [name, setName] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSendOTP = async () => {
    setError('')
    setLoading(true)

    const validation = validatePhoneNumber(phoneNumber)
    if (!validation.valid) {
      setError(validation.error || 'Invalid phone number')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: validation.formatted }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to send OTP')
        setLoading(false)
        return
      }

      setStep('otp')
    } catch (err) {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTP = async (code: string) => {
    setOtp(code)
    setError('')
    setLoading(true)

    const validation = validatePhoneNumber(phoneNumber)
    if (!validation.valid) {
      setError('Invalid phone number')
      setLoading(false)
      return
    }

    try {
      // First register the user
      const registerResponse = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: validation.formatted,
          code: code,
          name: name || undefined,
        }),
      })

      const registerData = await registerResponse.json()

      if (!registerResponse.ok) {
        if (registerResponse.status === 409) {
          // User exists, try to login instead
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
          return
        }

        setError(registerData.error || 'Registration failed')
        setLoading(false)
        return
      }

      // Auto login after registration
      const result = await signIn('credentials', {
        phoneNumber: validation.formatted,
        code: code,
        redirect: false,
      })

      if (result?.error) {
        setError('Registration successful but login failed. Please try logging in.')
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

  return (
    <div className="bg-white py-8 px-6 shadow rounded-lg">
      <h3 className="text-2xl font-bold text-center mb-6">
        {step === 'phone' ? 'Sign Up' : 'Verify Phone Number'}
      </h3>

      {step === 'phone' ? (
        <div className="space-y-4">
          <Input
            label="Name (Optional)"
            type="text"
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
          />
          <Input
            label="Phone Number"
            type="tel"
            placeholder="+1234567890"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            error={error}
            disabled={loading}
          />
          <Button
            onClick={handleSendOTP}
            disabled={loading || !phoneNumber}
            className="w-full"
          >
            {loading ? 'Sending...' : 'Send OTP'}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 text-center mb-4">
            We sent a verification code to {phoneNumber}
          </p>
          <OTPInput
            onComplete={handleVerifyOTP}
            error={error}
          />
          <Button
            onClick={() => setStep('phone')}
            variant="outline"
            className="w-full mt-4"
            disabled={loading}
          >
            Change Phone Number
          </Button>
        </div>
      )}
    </div>
  )
}

