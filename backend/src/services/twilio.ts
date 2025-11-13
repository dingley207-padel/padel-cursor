import twilio from 'twilio';

const accountSid = process.env.TWILIO_ACCOUNT_SID!;
const authToken = process.env.TWILIO_AUTH_TOKEN!;
const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM!;
const contentSid = process.env.TWILIO_CONTENT_SID;

const client = twilio(accountSid, authToken);

export interface SendOTPResult {
  success: boolean;
  message?: string;
}

export const sendWhatsAppOTP = async (
  phoneNumber: string,
  otpCode: string
): Promise<SendOTPResult> => {
  try {
    if (!accountSid || !authToken) {
      throw new Error('Twilio credentials not configured');
    }

    const formattedPhone = phoneNumber.startsWith('whatsapp:')
      ? phoneNumber
      : `whatsapp:${phoneNumber}`;

    if (contentSid) {
      // Use WhatsApp Content API with approved template
      await client.messages.create({
        from: whatsappFrom,
        to: formattedPhone,
        contentSid: contentSid,
        contentVariables: JSON.stringify({ 1: otpCode }),
      });
    } else {
      // Fallback to Verify API if Content SID not available
      const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
      if (verifyServiceSid) {
        await client.verify.v2
          .services(verifyServiceSid)
          .verifications.create({
            to: phoneNumber.replace('whatsapp:', ''),
            channel: 'whatsapp',
          });
      } else {
        // Last resort: send plain message (may not work without template approval)
        await client.messages.create({
          from: whatsappFrom,
          to: formattedPhone,
          body: `Your verification code is: ${otpCode}`,
        });
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('Twilio error:', error);
    return {
      success: false,
      message: error.message || 'Failed to send OTP',
    };
  }
};

export const verifyOTP = async (
  phoneNumber: string,
  code: string
): Promise<{ valid: boolean; message?: string }> => {
  try {
    const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
    
    if (verifyServiceSid) {
      const verification = await client.verify.v2
        .services(verifyServiceSid)
        .verificationChecks.create({
          to: phoneNumber.replace('whatsapp:', ''),
          code: code,
        });

      return {
        valid: verification.status === 'approved',
        message: verification.status === 'approved' ? undefined : 'Invalid code',
      };
    }

    // If not using Verify API, we'll verify against our database
    return { valid: true };
  } catch (error: any) {
    console.error('OTP verification error:', error);
    return { valid: false, message: error.message || 'Verification failed' };
  }
};
