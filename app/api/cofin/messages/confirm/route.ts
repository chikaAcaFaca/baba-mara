import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Confirm a message (heart-based agreement system)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { message_id } = await request.json();

    if (!message_id) {
      return NextResponse.json({ error: 'Missing message_id' }, { status: 400 });
    }

    // Call the database function to handle confirmation
    const { data, error } = await supabase.rpc('confirm_message', {
      p_message_id: message_id,
      p_user_id: user.id,
    });

    if (error) {
      console.error('Error confirming message:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      new_status: data,
    });
  } catch (error) {
    console.error('Error in confirm API:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
