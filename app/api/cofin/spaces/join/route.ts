import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Join a space via invite code
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { invite_code, display_name } = await request.json();

    if (!invite_code || !display_name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if user already has a space
    const { data: existingMembership } = await supabase
      .from('space_members')
      .select('space_id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (existingMembership) {
      return NextResponse.json({ error: 'User already has a space' }, { status: 400 });
    }

    // Find the space by invite code
    const { data: space, error: spaceError } = await supabase
      .from('shared_spaces')
      .select('*, space_members(*)')
      .eq('invite_code', invite_code.trim().toLowerCase())
      .eq('is_active', true)
      .gte('invite_expires_at', new Date().toISOString())
      .single();

    if (spaceError || !space) {
      return NextResponse.json({ error: 'Invalid or expired invite code' }, { status: 404 });
    }

    // Check if space is full (max 2 members)
    if (space.space_members && space.space_members.length >= 2) {
      return NextResponse.json({ error: 'This space already has 2 members' }, { status: 400 });
    }

    // Determine heart color (opposite of existing member)
    const existingColor = space.space_members?.[0]?.heart_color;
    const myColor = existingColor === 'blue' ? 'yellow' : 'blue';

    // Determine role based on space type
    const role = space.space_type === 'parents' ? 'parent' : space.space_type === 'housemates' ? 'housemate' : 'partner';

    // Join the space
    const { error: memberError } = await supabase
      .from('space_members')
      .insert({
        space_id: space.id,
        user_id: user.id,
        role,
        display_name,
        heart_color: myColor,
      });

    if (memberError) {
      console.error('Error joining space:', memberError);
      return NextResponse.json({ error: 'Failed to join space' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      space: {
        id: space.id,
        name: space.name,
      },
    });
  } catch (error) {
    console.error('Error in join API:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
