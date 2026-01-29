// COFIN Database Types
// Shared coordination app for two adults (parents/housemates)

export type Locale = 'en' | 'tr' | 'sr';

// ============================================================================
// ENUMS
// ============================================================================

export type SpaceType = 'parents' | 'housemates' | 'couple';

export type MemberRole = 'parent' | 'housemate' | 'partner';

export type HeartColor = 'blue' | 'yellow';

export type MessageType = 'text' | 'image' | 'voice' | 'system';

export type AgreementStatus = 'none' | 'blue_confirmed' | 'yellow_confirmed' | 'agreed';

export type EventType = 'one_time' | 'recurring';

export type LocationType = 'home_a' | 'home_b' | 'external' | 'school' | 'other';

export type EventStatus = 'scheduled' | 'completed' | 'cancelled';

export type ExpenseCategory =
  | 'school'
  | 'sport'
  | 'health'
  | 'clothing'
  | 'food'
  | 'entertainment'
  | 'transport'
  | 'gift_shared'
  | 'gift_personal'
  | 'other';

export type SplitType = 'shared' | 'personal';

export type ExpenseStatus = 'pending' | 'approved' | 'disputed' | 'settled';

export type SubscriptionStatus = 'active' | 'cancelled' | 'expired' | 'trial';

export type SubscriptionPlan = 'free' | 'basic' | 'premium';

export type AIQueryType = 'expense_query' | 'calendar_query' | 'summary' | 'reminder' | 'other';

export type ResponseType = 'text' | 'voice';

// ============================================================================
// TABLE TYPES
// ============================================================================

export interface SharedSpace {
  id: string; // UUID
  name: string;
  space_type: SpaceType;
  invite_code: string;
  invite_expires_at: string; // ISO timestamp
  is_active: boolean;
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
}

export interface SpaceMember {
  id: string; // UUID
  space_id: string; // UUID
  user_id: string; // UUID
  role: MemberRole;
  display_name: string | null;
  heart_color: HeartColor;
  is_active: boolean;
  joined_at: string; // ISO timestamp
}

export interface Child {
  id: string; // UUID
  space_id: string; // UUID
  name: string;
  nickname: string | null;
  birth_date: string | null; // Date string
  age_years: number | null;
  tags: string[];
  avatar_url: string | null;
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
  created_by: string | null; // UUID
}

export interface Message {
  id: string; // UUID
  space_id: string; // UUID
  sender_id: string; // UUID
  message_type: MessageType;
  content: string | null;
  media_url: string | null;
  media_duration: number | null; // seconds
  agreement_status: AgreementStatus;
  blue_confirmed_at: string | null; // ISO timestamp
  yellow_confirmed_at: string | null; // ISO timestamp
  agreed_at: string | null; // ISO timestamp
  reply_to_id: string | null; // UUID
  is_encrypted: boolean;
  encryption_key_id: string | null;
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
  is_deleted: boolean;
  deleted_at: string | null; // ISO timestamp
}

export interface CalendarEvent {
  id: string; // UUID
  space_id: string; // UUID
  title: string;
  description: string | null;
  event_type: EventType;
  recurrence_rule: string | null; // iCal RRULE
  recurrence_end_date: string | null; // Date string
  start_time: string; // ISO timestamp
  end_time: string | null; // ISO timestamp
  is_all_day: boolean;
  timezone: string;
  assigned_to: string | null; // UUID
  child_id: string | null; // UUID
  location_type: LocationType | null;
  location_name: string | null;
  location_address: string | null;
  source_message_id: string | null; // UUID
  reminder_minutes: number[];
  status: EventStatus;
  is_ai_generated: boolean;
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
  created_by: string | null; // UUID
}

export interface Expense {
  id: string; // UUID
  space_id: string; // UUID
  title: string;
  description: string | null;
  amount: number;
  currency: string;
  category: ExpenseCategory;
  split_type: SplitType;
  paid_by: string | null; // UUID
  child_id: string | null; // UUID
  receipt_url: string | null;
  is_ocr_processed: boolean;
  ocr_raw_text: string | null;
  source_message_id: string | null; // UUID
  expense_date: string; // Date string
  status: ExpenseStatus;
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
  created_by: string | null; // UUID
}

export interface TokenBalance {
  id: string; // UUID
  space_id: string; // UUID
  available_tokens: number;
  total_tokens_purchased: number;
  subscription_status: SubscriptionStatus | null;
  subscription_plan: SubscriptionPlan | null;
  subscription_renews_at: string | null; // ISO timestamp
  ai_queries_used: number;
  ocr_scans_used: number;
  voice_messages_sent: number;
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
}

export interface AIInteraction {
  id: string; // UUID
  space_id: string; // UUID
  user_id: string; // UUID
  query_text: string;
  query_type: AIQueryType | null;
  response_text: string | null;
  response_type: ResponseType;
  context_message_ids: string[] | null;
  context_event_ids: string[] | null;
  context_expense_ids: string[] | null;
  tokens_used: number;
  created_at: string; // ISO timestamp
}

export interface NotificationPreferences {
  id: string; // UUID
  user_id: string; // UUID
  space_id: string; // UUID
  push_enabled: boolean;
  push_new_message: boolean;
  push_agreement_confirmed: boolean;
  push_calendar_reminder: boolean;
  push_expense_added: boolean;
  fake_call_enabled: boolean;
  voice_notification_enabled: boolean;
  voice_notification_fallback_text: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string; // Time string
  quiet_hours_end: string; // Time string
  created_at: string; // ISO timestamp
  updated_at: string; // ISO timestamp
}

// ============================================================================
// INSERT TYPES
// ============================================================================

export type SharedSpaceInsert = Omit<SharedSpace, 'id' | 'created_at' | 'updated_at' | 'invite_code' | 'invite_expires_at'> & {
  invite_code?: string;
  invite_expires_at?: string;
};

export type SpaceMemberInsert = Omit<SpaceMember, 'id' | 'joined_at'>;

export type ChildInsert = Omit<Child, 'id' | 'created_at' | 'updated_at'>;

export type MessageInsert = Omit<Message, 'id' | 'created_at' | 'updated_at' | 'is_deleted' | 'deleted_at' | 'blue_confirmed_at' | 'yellow_confirmed_at' | 'agreed_at'>;

export type CalendarEventInsert = Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at'>;

export type ExpenseInsert = Omit<Expense, 'id' | 'created_at' | 'updated_at'>;

export type TokenBalanceInsert = Omit<TokenBalance, 'id' | 'created_at' | 'updated_at'>;

export type AIInteractionInsert = Omit<AIInteraction, 'id' | 'created_at'>;

export type NotificationPreferencesInsert = Omit<NotificationPreferences, 'id' | 'created_at' | 'updated_at'>;

// ============================================================================
// UPDATE TYPES
// ============================================================================

export type SharedSpaceUpdate = Partial<Omit<SharedSpace, 'id' | 'created_at'>>;

export type SpaceMemberUpdate = Partial<Omit<SpaceMember, 'id' | 'joined_at'>>;

export type ChildUpdate = Partial<Omit<Child, 'id' | 'created_at'>>;

export type MessageUpdate = Partial<Omit<Message, 'id' | 'created_at'>>;

export type CalendarEventUpdate = Partial<Omit<CalendarEvent, 'id' | 'created_at'>>;

export type ExpenseUpdate = Partial<Omit<Expense, 'id' | 'created_at'>>;

export type TokenBalanceUpdate = Partial<Omit<TokenBalance, 'id' | 'created_at'>>;

export type NotificationPreferencesUpdate = Partial<Omit<NotificationPreferences, 'id' | 'created_at'>>;

// ============================================================================
// EXTENDED TYPES (with relations)
// ============================================================================

export interface MessageWithSender extends Message {
  sender: {
    id: string;
    display_name: string | null;
    avatar_url: string | null;
    heart_color: HeartColor;
  };
  reply_to?: Message;
}

export interface CalendarEventWithDetails extends CalendarEvent {
  assigned_user?: {
    id: string;
    display_name: string | null;
  };
  child?: Child;
}

export interface ExpenseWithDetails extends Expense {
  paid_by_user?: {
    id: string;
    display_name: string | null;
  };
  child?: Child;
}

export interface SharedSpaceWithMembers extends SharedSpace {
  members: SpaceMember[];
  children: Child[];
  token_balance?: TokenBalance;
}

// ============================================================================
// EXPENSE BALANCE TYPE
// ============================================================================

export interface ExpenseBalance {
  user_id: string;
  total_paid: number;
  share_owed: number;
  net_balance: number; // positive = owed money, negative = owes money
}

// ============================================================================
// HEART EMOJI MAPPING
// ============================================================================

export const HEART_EMOJI: Record<AgreementStatus, string> = {
  none: '🤍', // Empty heart - no confirmation
  blue_confirmed: '💙', // Parent A confirmed
  yellow_confirmed: '💛', // Parent B confirmed
  agreed: '💚', // Both confirmed - DOGOVORENO
};

export const HEART_COLOR_EMOJI: Record<HeartColor, string> = {
  blue: '💙',
  yellow: '💛',
};

// ============================================================================
// DATABASE TYPE (for Supabase client)
// ============================================================================

export interface CofinDatabase {
  public: {
    Tables: {
      shared_spaces: {
        Row: SharedSpace;
        Insert: SharedSpaceInsert;
        Update: SharedSpaceUpdate;
      };
      space_members: {
        Row: SpaceMember;
        Insert: SpaceMemberInsert;
        Update: SpaceMemberUpdate;
      };
      children: {
        Row: Child;
        Insert: ChildInsert;
        Update: ChildUpdate;
      };
      messages: {
        Row: Message;
        Insert: MessageInsert;
        Update: MessageUpdate;
      };
      calendar_events: {
        Row: CalendarEvent;
        Insert: CalendarEventInsert;
        Update: CalendarEventUpdate;
      };
      expenses: {
        Row: Expense;
        Insert: ExpenseInsert;
        Update: ExpenseUpdate;
      };
      token_balances: {
        Row: TokenBalance;
        Insert: TokenBalanceInsert;
        Update: TokenBalanceUpdate;
      };
      ai_interactions: {
        Row: AIInteraction;
        Insert: AIInteractionInsert;
        Update: never; // Read-only
      };
      notification_preferences: {
        Row: NotificationPreferences;
        Insert: NotificationPreferencesInsert;
        Update: NotificationPreferencesUpdate;
      };
    };
    Functions: {
      confirm_message: {
        Args: { p_message_id: string; p_user_id: string };
        Returns: string; // New agreement status
      };
      get_agreed_messages: {
        Args: { p_space_id: string; p_limit?: number };
        Returns: Message[];
      };
      calculate_expense_balance: {
        Args: { p_space_id: string; p_start_date?: string; p_end_date?: string };
        Returns: ExpenseBalance[];
      };
      deduct_space_tokens: {
        Args: { p_space_id: string; p_tokens?: number };
        Returns: boolean;
      };
      get_space_member_count: {
        Args: { p_space_id: string };
        Returns: number;
      };
      is_space_member: {
        Args: { p_space_id: string; p_user_id: string };
        Returns: boolean;
      };
    };
  };
}
