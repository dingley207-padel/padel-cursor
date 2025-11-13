export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'member' | 'community_manager' | 'super_admin';
  profile_image: string | null;
  location: string | null;
  skill_level: 'beginner' | 'intermediate' | 'advanced' | null;
  gender: 'male' | 'female' | 'prefer_not_to_say' | null;
  otp_verified: boolean;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role_name: 'member' | 'community_manager' | 'super_admin';
  community_id: string | null;
  created_at: string;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  location: string;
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
  description: string;
  image: string | null;
  created_at: string;
}

export interface Session {
  id: string;
  community_id: string;
  sub_community_id: string | null;
  title: string;
  description: string;
  location: string;
  date: string;
  start_time: string;
  end_time: string;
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
  status: 'pending' | 'confirmed' | 'cancelled' | 'refunded';
  payment_status: 'pending' | 'completed' | 'refunded';
  amount_paid: number;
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
  stripe_payment_intent_id: string;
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

