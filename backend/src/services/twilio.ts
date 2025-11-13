import twilio from 'twilio';
import { supabase } from '../lib/supabase';

const accountSid = process.env.TWILIO_ACCOUNT_SID!;
const authToken = process.env.TWILIO_AUTH_TOKEN!;
const whatsappFrom = process.env.TWILIO_WHATSAPP_FROM!;
const contentSid = process.env.TWILIO_CONTENT_SID;

const twilioClient = twilio(accountSid, authToken);

export interface SendOTPResult {
  success: boolean;
  message?: string;
}

export async function sendOTP(phoneNumber: string): Promise<SendOTPResult> {
  try {
    // Generate 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP in database (expires in 10 minutes)
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);

    const { error: dbError } = await supabase
      .from('otp_codes')
      .insert({
        identifier: phoneNumber,
        code: otpCode,
        expires_at: expiresAt.toISOString(),
      });

    if (dbError) {
      console.error('Error storing OTP:', dbError);
      return { success: false, message: 'Failed to store OTP' };
    }

    // Send WhatsApp message
    if (contentSid) {
      // Use WhatsApp template with Content API
      await twilioClient.messages.create({
        from: whatsappFrom,
        to: `whatsapp:${phoneNumber}`,
        contentSid: contentSid,
        contentVariables: JSON.stringify({ 1: otpCode }),
      });
    } else {
      // Fallback to Verify API if Content SID not configured
      const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
      if (verifyServiceSid) {
        await twilioClient.verify.v2
          .services(verifyServiceSid)
          .verifications.create({
            to: phoneNumber,
            channel: 'whatsapp',
          });
      } else {
        return { success: false, message: 'Twilio not configured' };
      }
    }

    return { success: true };
  } catch (error: any) {
    console.error('Error sending OTP:', error);
    return { success: false, message: error.message || 'Failed to send OTP' };
  }
}

export async function verifyOTP(phoneNumber: string, code: string): Promise<boolean> {
  try {
    // Check OTP in database
    const { data, error } = await supabase
      .from('otp_codes')
      .select('*')
      .eq('identifier', phoneNumber)
      .eq('code', code)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) {
      return false;
    }

    // Delete used OTP
    await supabase
      .from('otp_codes')
      .delete()
      .eq('id', data.id);

    return true;
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return false;
  }
}

