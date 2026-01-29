-- COFIN Database Schema
-- Shared coordination app for two adults (parents/housemates)
-- MVP: Chat, Agreements, Calendar, Expenses

-- ============================================================================
-- SHARED_SPACES TABLE (2 adults per space)
-- ============================================================================
CREATE TABLE public.shared_spaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Space details
  name TEXT NOT NULL DEFAULT 'Family Space',
  space_type TEXT NOT NULL DEFAULT 'parents' CHECK (space_type IN ('parents', 'housemates', 'couple')),

  -- Invite system
  invite_code TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(6), 'hex'),
  invite_expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',

  -- Status
  is_active BOOLEAN DEFAULT true,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- SPACE_MEMBERS TABLE (links users to shared spaces)
-- ============================================================================
CREATE TABLE public.space_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  -- Member role (primarily for display purposes)
  role TEXT NOT NULL DEFAULT 'parent' CHECK (role IN ('parent', 'housemate', 'partner')),
  display_name TEXT,

  -- Heart color for agreement system
  heart_color TEXT NOT NULL CHECK (heart_color IN ('blue', 'yellow')),

  -- Status
  is_active BOOLEAN DEFAULT true,
  joined_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints: max 2 members per space
  UNIQUE(space_id, user_id),
  UNIQUE(space_id, heart_color)
);

-- ============================================================================
-- CHILDREN TABLE (associated with shared space)
-- ============================================================================
CREATE TABLE public.children (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,

  -- Child details
  name TEXT NOT NULL,
  nickname TEXT,
  birth_date DATE,
  age_years INTEGER, -- Can be calculated or manually set

  -- Tags/categories
  tags TEXT[] DEFAULT '{}',

  -- Avatar/photo
  avatar_url TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- ============================================================================
-- MESSAGES TABLE (Chat with Agreement System)
-- ============================================================================
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  -- Message content
  message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'voice', 'system')),
  content TEXT, -- For text messages
  media_url TEXT, -- For images/voice
  media_duration INTEGER, -- For voice messages (seconds)

  -- Agreement status
  -- 🤍 = 'none' (empty heart)
  -- 💙 = 'blue_confirmed' (parent A confirmed)
  -- 💛 = 'yellow_confirmed' (parent B confirmed)
  -- 💚 = 'agreed' (both confirmed - DOGOVORENO)
  agreement_status TEXT NOT NULL DEFAULT 'none'
    CHECK (agreement_status IN ('none', 'blue_confirmed', 'yellow_confirmed', 'agreed')),

  -- Confirmation timestamps
  blue_confirmed_at TIMESTAMPTZ,
  yellow_confirmed_at TIMESTAMPTZ,
  agreed_at TIMESTAMPTZ,

  -- Reply reference
  reply_to_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,

  -- E2E encryption metadata (client-side encryption)
  is_encrypted BOOLEAN DEFAULT false,
  encryption_key_id TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMPTZ
);

-- ============================================================================
-- CALENDAR_EVENTS TABLE
-- ============================================================================
CREATE TABLE public.calendar_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,

  -- Event details
  title TEXT NOT NULL,
  description TEXT,

  -- Event type
  event_type TEXT NOT NULL DEFAULT 'one_time' CHECK (event_type IN ('one_time', 'recurring')),

  -- Recurrence pattern (for recurring events)
  recurrence_rule TEXT, -- iCal RRULE format
  recurrence_end_date DATE,

  -- Date/time
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  is_all_day BOOLEAN DEFAULT false,
  timezone TEXT DEFAULT 'UTC',

  -- Assignment
  assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
  child_id UUID REFERENCES public.children(id) ON DELETE SET NULL,

  -- Location
  location_type TEXT CHECK (location_type IN ('home_a', 'home_b', 'external', 'school', 'other')),
  location_name TEXT,
  location_address TEXT,

  -- Linked to agreement (must be 💚 agreed)
  source_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,

  -- Reminder settings
  reminder_minutes INTEGER[] DEFAULT '{60, 1440}', -- 1 hour, 1 day before

  -- Status
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),

  -- AI-generated (PAID feature)
  is_ai_generated BOOLEAN DEFAULT false,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- ============================================================================
-- EXPENSES TABLE
-- ============================================================================
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,

  -- Expense details
  title TEXT NOT NULL,
  description TEXT,
  amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'RSD', -- Serbian Dinar default

  -- Category
  category TEXT NOT NULL CHECK (category IN (
    'school', 'sport', 'health', 'clothing', 'food',
    'entertainment', 'transport', 'gift_shared', 'gift_personal', 'other'
  )),

  -- Split type
  split_type TEXT NOT NULL DEFAULT 'shared' CHECK (split_type IN ('shared', 'personal')),
  paid_by UUID REFERENCES public.users(id) ON DELETE SET NULL,

  -- Associated child (optional)
  child_id UUID REFERENCES public.children(id) ON DELETE SET NULL,

  -- Receipt/proof
  receipt_url TEXT,

  -- OCR processed (PAID feature)
  is_ocr_processed BOOLEAN DEFAULT false,
  ocr_raw_text TEXT,

  -- Linked to agreement (must be 💚 agreed for shared expenses)
  source_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,

  -- Expense date (when it occurred)
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,

  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'disputed', 'settled')),

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- ============================================================================
-- TOKEN_BALANCES TABLE (for paid features)
-- ============================================================================
CREATE TABLE public.token_balances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,

  -- Token balance
  available_tokens INTEGER DEFAULT 0 CHECK (available_tokens >= 0),
  total_tokens_purchased INTEGER DEFAULT 0,

  -- Subscription info
  subscription_status TEXT CHECK (subscription_status IN ('active', 'cancelled', 'expired', 'trial')),
  subscription_plan TEXT CHECK (subscription_plan IN ('free', 'basic', 'premium')),
  subscription_renews_at TIMESTAMPTZ,

  -- Usage tracking
  ai_queries_used INTEGER DEFAULT 0,
  ocr_scans_used INTEGER DEFAULT 0,
  voice_messages_sent INTEGER DEFAULT 0,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(space_id)
);

-- ============================================================================
-- AI_INTERACTIONS TABLE (Cofi assistant logs)
-- ============================================================================
CREATE TABLE public.ai_interactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,

  -- Query details
  query_text TEXT NOT NULL,
  query_type TEXT CHECK (query_type IN ('expense_query', 'calendar_query', 'summary', 'reminder', 'other')),

  -- Response
  response_text TEXT,
  response_type TEXT DEFAULT 'text' CHECK (response_type IN ('text', 'voice')),

  -- Context (only 💚 agreed items are accessible to AI)
  context_message_ids UUID[],
  context_event_ids UUID[],
  context_expense_ids UUID[],

  -- Token cost
  tokens_used INTEGER DEFAULT 1,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- NOTIFICATION_PREFERENCES TABLE
-- ============================================================================
CREATE TABLE public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  space_id UUID NOT NULL REFERENCES public.shared_spaces(id) ON DELETE CASCADE,

  -- Push notifications (FREE)
  push_enabled BOOLEAN DEFAULT true,
  push_new_message BOOLEAN DEFAULT true,
  push_agreement_confirmed BOOLEAN DEFAULT true,
  push_calendar_reminder BOOLEAN DEFAULT true,
  push_expense_added BOOLEAN DEFAULT true,

  -- Fake call (PAID)
  fake_call_enabled BOOLEAN DEFAULT false,

  -- Voice notification (PAID)
  voice_notification_enabled BOOLEAN DEFAULT false,
  voice_notification_fallback_text BOOLEAN DEFAULT true,

  -- Quiet hours
  quiet_hours_enabled BOOLEAN DEFAULT false,
  quiet_hours_start TIME DEFAULT '22:00',
  quiet_hours_end TIME DEFAULT '07:00',

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(user_id, space_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Shared spaces
CREATE INDEX idx_shared_spaces_invite_code ON public.shared_spaces(invite_code);
CREATE INDEX idx_shared_spaces_is_active ON public.shared_spaces(is_active);

-- Space members
CREATE INDEX idx_space_members_space_id ON public.space_members(space_id);
CREATE INDEX idx_space_members_user_id ON public.space_members(user_id);

-- Children
CREATE INDEX idx_children_space_id ON public.children(space_id);

-- Messages
CREATE INDEX idx_messages_space_id ON public.messages(space_id);
CREATE INDEX idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX idx_messages_agreement_status ON public.messages(agreement_status);
CREATE INDEX idx_messages_created_at ON public.messages(created_at DESC);
CREATE INDEX idx_messages_agreed ON public.messages(space_id, agreement_status)
  WHERE agreement_status = 'agreed';

-- Calendar events
CREATE INDEX idx_calendar_events_space_id ON public.calendar_events(space_id);
CREATE INDEX idx_calendar_events_start_time ON public.calendar_events(start_time);
CREATE INDEX idx_calendar_events_assigned_to ON public.calendar_events(assigned_to);
CREATE INDEX idx_calendar_events_child_id ON public.calendar_events(child_id);

-- Expenses
CREATE INDEX idx_expenses_space_id ON public.expenses(space_id);
CREATE INDEX idx_expenses_category ON public.expenses(category);
CREATE INDEX idx_expenses_expense_date ON public.expenses(expense_date DESC);
CREATE INDEX idx_expenses_paid_by ON public.expenses(paid_by);

-- Token balances
CREATE INDEX idx_token_balances_space_id ON public.token_balances(space_id);

-- AI interactions
CREATE INDEX idx_ai_interactions_space_id ON public.ai_interactions(space_id);
CREATE INDEX idx_ai_interactions_created_at ON public.ai_interactions(created_at DESC);

-- Notification preferences
CREATE INDEX idx_notification_preferences_user_id ON public.notification_preferences(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.shared_spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.space_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.token_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- Helper function: Check if user is member of space
CREATE OR REPLACE FUNCTION is_space_member(p_space_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.space_members
    WHERE space_id = p_space_id
      AND user_id = p_user_id
      AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- SHARED_SPACES policies
CREATE POLICY "Users can view spaces they belong to"
  ON public.shared_spaces FOR SELECT
  USING (is_space_member(id, auth.uid()));

CREATE POLICY "Users can create spaces"
  ON public.shared_spaces FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Members can update their spaces"
  ON public.shared_spaces FOR UPDATE
  USING (is_space_member(id, auth.uid()));

-- SPACE_MEMBERS policies
CREATE POLICY "Members can view space members"
  ON public.space_members FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Users can join spaces"
  ON public.space_members FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Members can update own membership"
  ON public.space_members FOR UPDATE
  USING (user_id = auth.uid());

-- CHILDREN policies
CREATE POLICY "Members can view children in their spaces"
  ON public.children FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can add children"
  ON public.children FOR INSERT
  WITH CHECK (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can update children"
  ON public.children FOR UPDATE
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can delete children"
  ON public.children FOR DELETE
  USING (is_space_member(space_id, auth.uid()));

-- MESSAGES policies
CREATE POLICY "Members can view messages in their spaces"
  ON public.messages FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    is_space_member(space_id, auth.uid())
    AND sender_id = auth.uid()
  );

CREATE POLICY "Members can update messages (for agreement)"
  ON public.messages FOR UPDATE
  USING (is_space_member(space_id, auth.uid()));

-- CALENDAR_EVENTS policies
CREATE POLICY "Members can view calendar events"
  ON public.calendar_events FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can create calendar events"
  ON public.calendar_events FOR INSERT
  WITH CHECK (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can update calendar events"
  ON public.calendar_events FOR UPDATE
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can delete calendar events"
  ON public.calendar_events FOR DELETE
  USING (is_space_member(space_id, auth.uid()));

-- EXPENSES policies
CREATE POLICY "Members can view expenses"
  ON public.expenses FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can create expenses"
  ON public.expenses FOR INSERT
  WITH CHECK (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can update expenses"
  ON public.expenses FOR UPDATE
  USING (is_space_member(space_id, auth.uid()));

-- TOKEN_BALANCES policies
CREATE POLICY "Members can view token balances"
  ON public.token_balances FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "System can manage token balances"
  ON public.token_balances FOR ALL
  USING (is_space_member(space_id, auth.uid()));

-- AI_INTERACTIONS policies
CREATE POLICY "Members can view AI interactions"
  ON public.ai_interactions FOR SELECT
  USING (is_space_member(space_id, auth.uid()));

CREATE POLICY "Members can create AI interactions"
  ON public.ai_interactions FOR INSERT
  WITH CHECK (
    is_space_member(space_id, auth.uid())
    AND user_id = auth.uid()
  );

-- NOTIFICATION_PREFERENCES policies
CREATE POLICY "Users can view own notification preferences"
  ON public.notification_preferences FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own notification preferences"
  ON public.notification_preferences FOR ALL
  USING (user_id = auth.uid());

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to confirm message (heart system)
CREATE OR REPLACE FUNCTION confirm_message(
  p_message_id UUID,
  p_user_id UUID
)
RETURNS TEXT AS $$
DECLARE
  v_space_id UUID;
  v_heart_color TEXT;
  v_current_status TEXT;
  v_new_status TEXT;
BEGIN
  -- Get message space and current status
  SELECT space_id, agreement_status INTO v_space_id, v_current_status
  FROM public.messages
  WHERE id = p_message_id;

  IF v_space_id IS NULL THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  -- Get user's heart color
  SELECT heart_color INTO v_heart_color
  FROM public.space_members
  WHERE space_id = v_space_id AND user_id = p_user_id AND is_active = true;

  IF v_heart_color IS NULL THEN
    RAISE EXCEPTION 'User is not a member of this space';
  END IF;

  -- Determine new status
  IF v_current_status = 'none' THEN
    -- First confirmation
    IF v_heart_color = 'blue' THEN
      v_new_status := 'blue_confirmed';
      UPDATE public.messages
      SET agreement_status = v_new_status, blue_confirmed_at = NOW()
      WHERE id = p_message_id;
    ELSE
      v_new_status := 'yellow_confirmed';
      UPDATE public.messages
      SET agreement_status = v_new_status, yellow_confirmed_at = NOW()
      WHERE id = p_message_id;
    END IF;
  ELSIF v_current_status = 'blue_confirmed' AND v_heart_color = 'yellow' THEN
    -- Second confirmation (yellow after blue) -> AGREED
    v_new_status := 'agreed';
    UPDATE public.messages
    SET agreement_status = v_new_status, yellow_confirmed_at = NOW(), agreed_at = NOW()
    WHERE id = p_message_id;
  ELSIF v_current_status = 'yellow_confirmed' AND v_heart_color = 'blue' THEN
    -- Second confirmation (blue after yellow) -> AGREED
    v_new_status := 'agreed';
    UPDATE public.messages
    SET agreement_status = v_new_status, blue_confirmed_at = NOW(), agreed_at = NOW()
    WHERE id = p_message_id;
  ELSE
    -- Already confirmed by this user or fully agreed
    v_new_status := v_current_status;
  END IF;

  RETURN v_new_status;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get agreed messages (for AI)
CREATE OR REPLACE FUNCTION get_agreed_messages(
  p_space_id UUID,
  p_limit INTEGER DEFAULT 50
)
RETURNS SETOF public.messages AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM public.messages
  WHERE space_id = p_space_id
    AND agreement_status = 'agreed'
    AND is_deleted = false
  ORDER BY agreed_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate expense balance between users
CREATE OR REPLACE FUNCTION calculate_expense_balance(
  p_space_id UUID,
  p_start_date DATE DEFAULT NULL,
  p_end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  user_id UUID,
  total_paid DECIMAL(10, 2),
  share_owed DECIMAL(10, 2),
  net_balance DECIMAL(10, 2)
) AS $$
BEGIN
  RETURN QUERY
  WITH shared_expenses AS (
    SELECT
      paid_by,
      SUM(amount) as total
    FROM public.expenses
    WHERE space_id = p_space_id
      AND split_type = 'shared'
      AND status IN ('approved', 'settled')
      AND (p_start_date IS NULL OR expense_date >= p_start_date)
      AND (p_end_date IS NULL OR expense_date <= p_end_date)
    GROUP BY paid_by
  ),
  total_shared AS (
    SELECT COALESCE(SUM(total), 0) as grand_total
    FROM shared_expenses
  ),
  members AS (
    SELECT sm.user_id
    FROM public.space_members sm
    WHERE sm.space_id = p_space_id AND sm.is_active = true
  )
  SELECT
    m.user_id,
    COALESCE(se.total, 0) as total_paid,
    (SELECT grand_total / 2 FROM total_shared) as share_owed,
    COALESCE(se.total, 0) - (SELECT grand_total / 2 FROM total_shared) as net_balance
  FROM members m
  LEFT JOIN shared_expenses se ON se.paid_by = m.user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to deduct tokens from space
CREATE OR REPLACE FUNCTION deduct_space_tokens(
  p_space_id UUID,
  p_tokens INTEGER DEFAULT 1
)
RETURNS BOOLEAN AS $$
DECLARE
  v_available_tokens INTEGER;
BEGIN
  SELECT available_tokens INTO v_available_tokens
  FROM public.token_balances
  WHERE space_id = p_space_id;

  IF v_available_tokens IS NULL OR v_available_tokens < p_tokens THEN
    RETURN FALSE;
  END IF;

  UPDATE public.token_balances
  SET available_tokens = available_tokens - p_tokens
  WHERE space_id = p_space_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get member count for a space
CREATE OR REPLACE FUNCTION get_space_member_count(p_space_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM public.space_members
    WHERE space_id = p_space_id AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to limit space to 2 members
CREATE OR REPLACE FUNCTION enforce_max_members()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT get_space_member_count(NEW.space_id)) >= 2 THEN
    RAISE EXCEPTION 'A shared space can have maximum 2 members';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_max_members
  BEFORE INSERT ON public.space_members
  FOR EACH ROW EXECUTE FUNCTION enforce_max_members();

-- Triggers for updated_at
CREATE TRIGGER update_shared_spaces_updated_at
  BEFORE UPDATE ON public.shared_spaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_children_updated_at
  BEFORE UPDATE ON public.children
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calendar_events_updated_at
  BEFORE UPDATE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_token_balances_updated_at
  BEFORE UPDATE ON public.token_balances
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- INITIAL TOKEN BALANCE ON SPACE CREATION
-- ============================================================================
CREATE OR REPLACE FUNCTION create_initial_token_balance()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.token_balances (space_id, subscription_plan, subscription_status)
  VALUES (NEW.id, 'free', 'trial');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_token_balance_on_space
  AFTER INSERT ON public.shared_spaces
  FOR EACH ROW EXECUTE FUNCTION create_initial_token_balance();
