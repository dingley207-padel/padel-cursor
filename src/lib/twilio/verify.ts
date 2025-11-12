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

export async function sendOTP(phoneNumber: string): Promise<{ success: boolean; message?: string }> {
  try {
    const twilioClient = getTwilioClient()
    const serviceSid = getVerifyServiceSid()

    const verification = await twilioClient.verify.v2
      .services(serviceSid)
      .verifications
      .create({
        to: phoneNumber,
        channel: 'sms',
      })

    return {
      success: true,
      message: verification.status,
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
  } catch (error: any) {
    console.error('Error verifying OTP:', error)
    return {
      success: false,
      valid: false,
      message: error.message || 'Failed to verify OTP',
    }
  }
}

