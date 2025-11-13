import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { supabase } from '../utils/supabase';

const expo = new Expo();

export interface NotificationData {
  title: string;
  body: string;
  data?: Record<string, any>;
}

export const sendPushNotification = async (
  userId: string,
  notification: NotificationData
): Promise<boolean> => {
  try {
    // Get user's push tokens
    const { data: pushTokens } = await supabase
      .from('push_tokens')
      .select('token')
      .eq('user_id', userId);

    if (!pushTokens || pushTokens.length === 0) {
      return false;
    }

    const messages: ExpoPushMessage[] = pushTokens.map((pt) => ({
      to: pt.token,
      sound: 'default',
      title: notification.title,
      body: notification.body,
      data: notification.data || {},
    }));

    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Error sending push notifications:', error);
      }
    }

    return true;
  } catch (error) {
    console.error('Push notification error:', error);
    return false;
  }
};

export const sendPushNotificationsToCommunity = async (
  communityId: string,
  notification: NotificationData,
  subCommunityId?: string
): Promise<number> => {
  try {
    // Get all community members
    let query = supabase
      .from('community_memberships')
      .select('user_id')
      .eq('community_id', communityId);

    const { data: memberships } = await query;

    if (!memberships || memberships.length === 0) {
      return 0;
    }

    const userIds = memberships.map((m) => m.user_id);
    let notified = 0;

    // Send to each user
    for (const userId of userIds) {
      const success = await sendPushNotification(userId, notification);
      if (success) {
        notified++;
      }
    }

    return notified;
  } catch (error) {
    console.error('Error sending community notifications:', error);
    return 0;
  }
};

