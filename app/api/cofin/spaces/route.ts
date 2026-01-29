import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Create a new space
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, space_type, display_name } = await request.json();

    if (!space_type || !display_name) {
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

    // Create the shared space
    const { data: space, error: spaceError } = await supabase
      .from('shared_spaces')
      .insert({
        name: name || `${display_name}'s Space`,
        space_type,
      })
      .select()
      .single();

    if (spaceError) {
      console.error('Error creating space:', spaceError);
      return NextResponse.json({ error: 'Failed to create space' }, { status: 500 });
    }

    // Determine role based on space type
    const role = space_type === 'parents' ? 'parent' : space_type === 'housemates' ? 'housemate' : 'partner';

    // Add user as first member (blue heart)
    const { error: memberError } = await supabase
      .from('space_members')
      .insert({
        space_id: space.id,
        user_id: user.id,
        role,
        display_name,
        heart_color: 'blue',
      });

    if (memberError) {
      console.error('Error adding member:', memberError);
      // Try to clean up the space
      await supabase.from('shared_spaces').delete().eq('id', space.id);
      return NextResponse.json({ error: 'Failed to join space' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      space: {
        id: space.id,
        name: space.name,
        invite_code: space.invite_code,
      },
    });
  } catch (error) {
    console.error('Error in spaces API:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}

// Get user's space
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: membership } = await supabase
      .from('space_members')
      .select(`
        *,
        shared_spaces (
          *,
          space_members (
            id,
            user_id,
            display_name,
            heart_color,
            is_active,
            users (id, email, full_name, avatar_url)
          ),
          children (*),
          token_balances (*)
        )
      `)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (!membership) {
      return NextResponse.json({ error: 'No space found' }, { status: 404 });
    }

    return NextResponse.json(membership);
  } catch (error) {
    console.error('Error in spaces API:', error);
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
