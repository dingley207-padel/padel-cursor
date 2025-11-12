import twilio from 'twilio'

// Lazy initialization to avoid errors during build time
let client: twilio.Twilio | null = null
let verifyServiceSid: string | null = null

function getTwilioClient(): twilio.Twilio {
  if (!process.env.TWILIO_ACCOUNT_SID) {
    throw new Error('TWILIO_ACCOUNT_SID is not set')
  }

  if (!process.env.TWILIO_AUTH_TOKEN) {
    throw new Error('TWILIO_AUTH_TOKEN is not set')
  }

  if (!client) {
    client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    )
  }

  return client
}

function getVerifyServiceSid(): string {
  if (!process.env.TWILIO_VERIFY_SERVICE_SID) {
    throw new Error('TWILIO_VERIFY_SERVICE_SID is not set')
  }

  if (!verifyServiceSid) {
    verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID
  }

  return verifyServiceSid
}

function getWhatsAppFrom(): string {
  if (!process.env.TWILIO_WHATSAPP_FROM) {
    throw new Error('TWILIO_WHATSAPP_FROM is not set')
  }
  return process.env.TWILIO_WHATSAPP_FROM
}

function getContentSid(): string {
  if (!process.env.TWILIO_CONTENT_SID) {
    throw new Error('TWILIO_CONTENT_SID is not set')
  }
  return process.env.TWILIO_CONTENT_SID
}

// Generate a 6-digit OTP code
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function sendOTP(phoneNumber: string): Promise<{ success: boolean; message?: string; code?: string }> {
  try {
    const twilioClient = getTwilioClient()
    
    // Check if we should use WhatsApp with templates or Verify API
    const useWhatsAppTemplate = process.env.TWILIO_WHATSAPP_FROM && process.env.TWILIO_CONTENT_SID
    const useVerifyAPI = process.env.TWILIO_VERIFY_SERVICE_SID

    if (useWhatsAppTemplate) {
      // Use WhatsApp Messaging API with Content templates
      const whatsappFrom = getWhatsAppFrom()
      const contentSid = getContentSid()
      const otpCode = generateOTP()

      // Format phone number for WhatsApp (ensure it starts with whatsapp:)
      const whatsappTo = phoneNumber.startsWith('whatsapp:')
        ? phoneNumber
        : `whatsapp:${phoneNumber}`

      // Send WhatsApp message with template
      const message = await twilioClient.messages.create({
        from: whatsappFrom,
        to: whatsappTo,
        contentSid: contentSid,
        contentVariables: JSON.stringify({
          '1': otpCode, // OTP code as first variable
        }),
      })

      // Store OTP in database for verification
      const { prisma } = await import('@/lib/db/prisma')
      
      // Delete any existing unverified OTPs for this number
      await prisma.otpVerification.deleteMany({
        where: {
          phoneNumber: phoneNumber,
          verified: false,
        },
      })

      // Create new OTP record (expires in 10 minutes)
      await prisma.otpVerification.create({
        data: {
          phoneNumber: phoneNumber,
          code: otpCode, // In production, hash this
          expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
          verified: false,
          attempts: 0,
        },
      })

      return {
        success: true,
        message: message.status,
      }
    } else if (useVerifyAPI) {
      // Use Twilio Verify API (supports SMS or WhatsApp channel)
      const serviceSid = getVerifyServiceSid()
      
      // Use WhatsApp if available, otherwise SMS (but SMS might be disabled)
      let channel = 'whatsapp'
      if (!process.env.TWILIO_WHATSAPP_FROM) {
        channel = 'sms'
      }

      // Format phone number for WhatsApp if using WhatsApp channel
      const toNumber = channel === 'whatsapp' && !phoneNumber.startsWith('whatsapp:')
        ? `whatsapp:${phoneNumber}`
        : phoneNumber

      const verification = await twilioClient.verify.v2
        .services(serviceSid)
        .verifications
        .create({
          to: toNumber,
          channel: channel,
        })

      return {
        success: true,
        message: verification.status,
      }
    } else {
      throw new Error('Either TWILIO_WHATSAPP_FROM + TWILIO_CONTENT_SID or TWILIO_VERIFY_SERVICE_SID must be set')
    }
  } catch (error: any) {
    console.error('Error sending OTP:', error)
    return {
      success: false,
      message: error.message || 'Failed to send OTP',
    }
  }
}

export async function verifyOTP(
  phoneNumber: string,
  code: string
): Promise<{ success: boolean; message?: string; valid: boolean }> {
  try {
    const twilioClient = getTwilioClient()
    
    // Check if we're using WhatsApp templates or Verify API
    const useWhatsAppTemplate = process.env.TWILIO_WHATSAPP_FROM && process.env.TWILIO_CONTENT_SID
    const useVerifyAPI = process.env.TWILIO_VERIFY_SERVICE_SID

    if (useWhatsAppTemplate) {
      // When using WhatsApp templates, verify OTP from database
      const { prisma } = await import('@/lib/db/prisma')
      
      // Find the most recent OTP for this phone number
      const otpRecord = await prisma.otpVerification.findFirst({
        where: {
          phoneNumber: phoneNumber,
          verified: false,
          expiresAt: {
            gt: new Date(), // Not expired
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      })

      if (!otpRecord) {
        return {
          success: false,
          valid: false,
          message: 'OTP not found or expired',
        }
      }

      // Check attempts
      if (otpRecord.attempts >= 3) {
        return {
          success: false,
          valid: false,
          message: 'Too many attempts. Please request a new OTP.',
        }
      }

      // Verify the code (in production, you'd hash the code)
      // For now, simple comparison (you should hash codes in production)
      const isValid = otpRecord.code === code

      if (isValid) {
        // Mark as verified
        await prisma.otpVerification.update({
          where: { id: otpRecord.id },
          data: { verified: true },
        })

        return {
          success: true,
          valid: true,
          message: 'OTP verified successfully',
        }
      } else {
        // Increment attempts
        await prisma.otpVerification.update({
          where: { id: otpRecord.id },
          data: { attempts: { increment: 1 } },
        })

        return {
          success: false,
          valid: false,
          message: 'Invalid OTP code',
        }
      }
    } else if (useVerifyAPI) {
      // Use Twilio Verify API
      const serviceSid = getVerifyServiceSid()

      const verificationCheck = await twilioClient.verify.v2
        .services(serviceSid)
        .verificationChecks
        .create({
          to: phoneNumber,
          code: code,
        })

      return {
        success: true,
        valid: verificationCheck.status === 'approved',
        message: verificationCheck.status,
      }
    } else {
      throw new Error('Either TWILIO_WHATSAPP_FROM + TWILIO_CONTENT_SID or TWILIO_VERIFY_SERVICE_SID must be set')
    }
  } catch (error: any) {
    console.error('Error verifying OTP:', error)
    return {
      success: false,
      valid: false,
      message: error.message || 'Failed to verify OTP',
    }
  }
}

