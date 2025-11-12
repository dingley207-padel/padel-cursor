'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { z } from 'zod'

const sessionSchema = z.object({
  communityId: z.string().min(1, 'Community is required'),
  title: z.string().min(1, 'Title is required').max(100, 'Title is too long'),
  description: z.string().max(500, 'Description is too long').optional(),
  datetime: z.string().min(1, 'Date and time are required'),
  location: z.string().max(200, 'Location is too long').optional(),
  price: z.number().min(0, 'Price cannot be negative').max(10000, 'Price is too high'),
  maxPlayers: z.number().int().min(2, 'Minimum 2 players').max(20, 'Maximum 20 players'),
  visibility: z.boolean().default(true),
})

export default function NewSessionPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [communities, setCommunities] = useState<Array<{ id: string; name: string }>>([])
  const [loadingCommunities, setLoadingCommunities] = useState(true)
  const [formData, setFormData] = useState({
    communityId: '',
    title: '',
    description: '',
    datetime: '',
    location: '',
    price: '0',
    maxPlayers: '4',
    visibility: true,
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    // Fetch user's communities
    fetch('/api/communities')
      .then((res) => res.json())
      .then((data) => {
        if (data.communities) {
          setCommunities(data.communities)
        }
      })
      .catch((err) => {
        console.error('Error fetching communities:', err)
        setError('Failed to load communities')
      })
      .finally(() => setLoadingCommunities(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setFieldErrors({})

    // Validate
    const validationData = {
      ...formData,
      price: parseFloat(formData.price) || 0,
      maxPlayers: parseInt(formData.maxPlayers) || 4,
    }

    const result = sessionSchema.safeParse(validationData)
    if (!result.success) {
      const errors: Record<string, string> = {}
      result.error.issues.forEach((issue) => {
        if (issue.path[0]) {
          errors[issue.path[0] as string] = issue.message
        }
      })
      setFieldErrors(errors)
      return
    }

    // Validate datetime is in the future
    const sessionDate = new Date(result.data.datetime)
    if (sessionDate < new Date()) {
      setFieldErrors({ datetime: 'Session must be in the future' })
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create session')
      }

      router.push(`/dashboard/sessions/${data.session.id}`)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
      setLoading(false)
    }
  }

  // Get minimum datetime (now + 1 hour)
  const minDateTime = new Date(Date.now() + 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16)

  return (
    <div className="px-4 py-6 sm:px-0 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Create Session</h1>
        <p className="text-gray-600 mt-2">
          Schedule a new padel session for your community
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white shadow rounded-lg p-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {loadingCommunities ? (
          <div className="text-gray-600">Loading communities...</div>
        ) : communities.length === 0 ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800 mb-2">
              You need to create a community first.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push('/dashboard/communities/new')}
            >
              Create Community
            </Button>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Community *
            </label>
            <select
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={formData.communityId}
              onChange={(e) =>
                setFormData({ ...formData, communityId: e.target.value })
              }
              disabled={loading}
              required
            >
              <option value="">Select a community</option>
              {communities.map((community) => (
                <option key={community.id} value={community.id}>
                  {community.name}
                </option>
              ))}
            </select>
            {fieldErrors.communityId && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.communityId}</p>
            )}
          </div>
        )}

        <Input
          label="Session Title *"
          placeholder="e.g., Evening Doubles Match"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          error={fieldErrors.title}
          disabled={loading}
          required
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            rows={4}
            placeholder="Describe the session..."
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            disabled={loading}
            maxLength={500}
          />
          <p className="mt-1 text-xs text-gray-500">
            {formData.description.length}/500 characters
          </p>
          {fieldErrors.description && (
            <p className="mt-1 text-sm text-red-600">{fieldErrors.description}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Date & Time *
          </label>
          <input
            type="datetime-local"
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={formData.datetime}
            onChange={(e) =>
              setFormData({ ...formData, datetime: e.target.value })
            }
            min={minDateTime}
            disabled={loading}
            required
          />
          {fieldErrors.datetime && (
            <p className="mt-1 text-sm text-red-600">{fieldErrors.datetime}</p>
          )}
        </div>

        <Input
          label="Location"
          placeholder="e.g., Court 1, Central Padel Club"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          error={fieldErrors.location}
          disabled={loading}
        />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Price ($) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: e.target.value })
              }
              disabled={loading}
              required
            />
            {fieldErrors.price && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.price}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Players *
            </label>
            <input
              type="number"
              min="2"
              max="20"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={formData.maxPlayers}
              onChange={(e) =>
                setFormData({ ...formData, maxPlayers: e.target.value })
              }
              disabled={loading}
              required
            />
            {fieldErrors.maxPlayers && (
              <p className="mt-1 text-sm text-red-600">{fieldErrors.maxPlayers}</p>
            )}
          </div>
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="visibility"
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            checked={formData.visibility}
            onChange={(e) =>
              setFormData({ ...formData, visibility: e.target.checked })
            }
            disabled={loading}
          />
          <label htmlFor="visibility" className="ml-2 text-sm text-gray-700">
            Make session visible to all users
          </label>
        </div>

        <div className="flex gap-4 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading || loadingCommunities || communities.length === 0}>
            {loading ? 'Creating...' : 'Create Session'}
          </Button>
        </div>
      </form>
    </div>
  )
}

