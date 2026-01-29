import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Send a new message
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { space_id, message_type, content, media_url, media_duration, reply_to_id } = await request.json();

    if (!space_id || !message_type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify user is member of space
    const { data: membership } = await supabase
      .from('space_members')
      .select('*')
      .eq('space_id', space_id)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Not a member of this space' }, { status: 403 });
    }

    // Insert message
    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        space_id,
        sender_id: user.id,
        message_type,
        content: content || null,
        media_url: media_url || null,
        media_duration: media_duration || null,
        reply_to_id: reply_to_id || null,
        agreement_status: 'none',
      })
      .select(`
        *,
        sender:users!messages_sender_id_fkey(id, full_name, avatar_url)
      `)
      .single();

    if (error) {
      console.error('Error inserting message:', error);
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
    }

    return NextResponse.json(message);
  } catch (error) {
    console.error('Error in messages API:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}

// Get messages for a space
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const space_id = searchParams.get('space_id');
    const limit = parseInt(searchParams.get('limit') || '50');
    const before = searchParams.get('before'); // Cursor for pagination

    if (!space_id) {
      return NextResponse.json({ error: 'Missing space_id' }, { status: 400 });
    }

    // Verify user is member of space
    const { data: membership } = await supabase
      .from('space_members')
      .select('*')
      .eq('space_id', space_id)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'Not a member of this space' }, { status: 403 });
    }

    // Build query
    let query = supabase
      .from('messages')
      .select(`
        *,
        sender:users!messages_sender_id_fkey(id, full_name, avatar_url)
      `)
      .eq('space_id', space_id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (before) {
      query = query.lt('created_at', before);
    }

    const { data: messages, error } = await query;

    if (error) {
      console.error('Error fetching messages:', error);
      return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
    }

    return NextResponse.json(messages?.reverse() || []);
  } catch (error) {
    console.error('Error in messages API:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
