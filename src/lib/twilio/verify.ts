import twilio from 'twilio'

if (!process.env.TWILIO_ACCOUNT_SID) {
  throw new Error('TWILIO_ACCOUNT_SID is not set')
}

if (!process.env.TWILIO_AUTH_TOKEN) {
  throw new Error('TWILIO_AUTH_TOKEN is not set')
}

if (!process.env.TWILIO_VERIFY_SERVICE_SID) {
  throw new Error('TWILIO_VERIFY_SERVICE_SID is not set')
}

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
)

const VERIFY_SERVICE_SID = process.env.TWILIO_VERIFY_SERVICE_SID

export async function sendOTP(phoneNumber: string): Promise<{ success: boolean; message?: string }> {
  try {
    const verification = await client.verify.v2
      .services(VERIFY_SERVICE_SID)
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
    const verificationCheck = await client.verify.v2
      .services(VERIFY_SERVICE_SID)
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

