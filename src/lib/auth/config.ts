import { NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from '@/lib/db/prisma'
import { verifyOTP } from '@/lib/twilio/verify'

export const authConfig: NextAuthConfig = {
  providers: [
    Credentials({
      name: 'Phone OTP',
      credentials: {
        phoneNumber: { label: 'Phone Number', type: 'text' },
        code: { label: 'OTP Code', type: 'text' },
      },
      async authorize(credentials) {
        if (!credentials?.phoneNumber || !credentials?.code) {
          return null
        }

        // Verify OTP with Twilio
        const verification = await verifyOTP(
          credentials.phoneNumber as string,
          credentials.code as string
        )

        if (!verification.valid) {
          return null
        }

        // Find or create user
        let user = await prisma.user.findUnique({
          where: { phoneNumber: credentials.phoneNumber as string },
        })

        if (!user) {
          // Create new user if doesn't exist
          user = await prisma.user.create({
            data: {
              phoneNumber: credentials.phoneNumber as string,
              phoneVerified: true,
              phoneVerifiedAt: new Date(),
            },
          })
        } else if (!user.phoneVerified) {
          // Update verification status if not verified
          user = await prisma.user.update({
            where: { id: user.id },
            data: {
              phoneVerified: true,
              phoneVerifiedAt: new Date(),
            },
          })
        }

        return {
          id: user.id,
          phoneNumber: user.phoneNumber,
          name: user.name,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.phoneNumber = user.phoneNumber
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.phoneNumber = token.phoneNumber as string
        session.user.role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET,
}

