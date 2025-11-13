// Database type definitions matching Supabase schema

export interface User {
  id: string;
  email: string;
  phone: string;
  name: string;
  password_hash: string;
  role: 'member' | 'community_manager' | 'super_admin';
  profile_image: string | null;
  location: string | null;
  skill_level: 'beginner' | 'intermediate' | 'advanced' | null;
  gender: 'male' | 'female' | 'prefer_not_to_say' | null;
  otp_verified: boolean;
  created_at: string;
}

export interface Community {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  owner_id: string;
  logo: string | null;
  membership_fee: number;
  stripe_price_id: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  x_url: string | null;
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubCommunity {
  id: string;
  community_id: string;
  name: string;
  description: string | null;
  image: string | null;
  created_at: string;
}

export interface Session {
  id: string;
  community_id: string;
  sub_community_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  date: string; // ISO date
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  duration_minutes: number;
  max_participants: number;
  current_participants: number;
  price: number;
  stripe_price_id: string | null;
  skill_level: 'beginner' | 'intermediate' | 'advanced' | 'all' | null;
  gender_restriction: 'male' | 'female' | 'mixed' | null;
  status: 'upcoming' | 'completed' | 'cancelled';
  created_by: string;
  created_at: string;
}

export interface Booking {
  id: string;
  user_id: string;
  session_id: string;
  status: 'confirmed' | 'cancelled';
  payment_status: 'completed' | 'refunded';
  amount_paid: number;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role_name: 'member' | 'community_manager' | 'super_admin';
  community_id: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  community_id: string;
  sub_community_id: string | null;
  sender_id: string;
  sender_name: string;
  message: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  community_id: string;
  sub_community_id: string | null;
  title: string;
  message: string;
  created_by: string;
  created_at: string;
}

export interface Friendship {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  session_id: string | null;
  community_id: string | null;
  type: 'session' | 'membership';
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'refunded';
  stripe_payment_intent_id: string | null;
  created_at: string;
}

export interface PendingRegistration {
  id: string;
  email: string;
  phone: string;
  name: string;
  password_hash: string;
  created_at: string;
}

export interface OTPCode {
  id: string;
  identifier: string;
  code: string;
  expires_at: string;
  created_at: string;
}

export interface PushToken {
  id: string;
  user_id: string;
  token: string;
  device_type: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionTemplate {
  id: string;
  community_id: string;
  sub_community_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  start_time: string;
  duration_minutes: number;
  max_participants: number;
  price: number;
  skill_level: string | null;
  gender_restriction: string | null;
  created_by: string;
  created_at: string;
}

