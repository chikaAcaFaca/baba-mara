import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import Anthropic from '@anthropic-ai/sdk';

// Cofi AI Assistant - Only reads agreed (💚) messages
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { space_id, query, locale } = await request.json();

    if (!space_id || !query) {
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

    // Check token balance
    const { data: tokenBalance } = await supabase
      .from('token_balances')
      .select('*')
      .eq('space_id', space_id)
      .single();

    const hasPaidAccess = tokenBalance?.subscription_plan && tokenBalance.subscription_plan !== 'free';
    const hasTokens = tokenBalance?.available_tokens && tokenBalance.available_tokens > 0;

    if (!hasPaidAccess && !hasTokens) {
      return NextResponse.json({ error: 'No AI tokens available' }, { status: 403 });
    }

    // Gather context from agreed messages only
    const { data: agreedMessages } = await supabase
      .from('messages')
      .select('content, created_at')
      .eq('space_id', space_id)
      .eq('agreement_status', 'agreed')
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(20);

    // Get calendar events
    const { data: upcomingEvents } = await supabase
      .from('calendar_events')
      .select('title, start_time, assigned_to, children(name)')
      .eq('space_id', space_id)
      .eq('status', 'scheduled')
      .gte('start_time', new Date().toISOString())
      .order('start_time', { ascending: true })
      .limit(10);

    // Get recent expenses
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const { data: expenses } = await supabase
      .from('expenses')
      .select('title, amount, category, expense_date, split_type')
      .eq('space_id', space_id)
      .gte('expense_date', startOfMonth.toISOString().split('T')[0])
      .order('expense_date', { ascending: false })
      .limit(20);

    // Get children info
    const { data: children } = await supabase
      .from('children')
      .select('name, age_years')
      .eq('space_id', space_id);

    // Build context for AI
    const context = `
You are Cofi, a helpful AI assistant for a co-parenting/coordination app called COFIN.
You help two adults coordinate schedules, expenses, and agreements about their shared responsibilities.

IMPORTANT RULES:
1. You only have access to AGREED (💚) messages - these are messages both parents confirmed
2. You do NOT make decisions for users - you only help organize and summarize information
3. You are neutral and do NOT take sides
4. Keep responses concise and helpful
5. Respond in ${locale === 'sr' ? 'Serbian' : locale === 'tr' ? 'Turkish' : 'English'}

CONTEXT:
${children && children.length > 0 ? `Children: ${children.map(c => `${c.name} (${c.age_years || '?'} years)`).join(', ')}` : 'No children registered'}

Recent Agreed Messages (💚):
${agreedMessages && agreedMessages.length > 0
  ? agreedMessages.map(m => `- "${m.content}" (${new Date(m.created_at).toLocaleDateString()})`).join('\n')
  : 'No agreed messages yet'}

Upcoming Events:
${upcomingEvents && upcomingEvents.length > 0
  ? upcomingEvents.map(e => `- ${e.title} on ${new Date(e.start_time).toLocaleDateString()}`).join('\n')
  : 'No upcoming events'}

This Month's Expenses:
${expenses && expenses.length > 0
  ? expenses.map(e => `- ${e.title}: ${e.amount} RSD (${e.category}, ${e.split_type})`).join('\n')
  : 'No expenses this month'}

Total expenses this month: ${expenses ? expenses.reduce((sum, e) => sum + Number(e.amount), 0).toLocaleString() : 0} RSD
Shared expenses: ${expenses ? expenses.filter(e => e.split_type === 'shared').reduce((sum, e) => sum + Number(e.amount), 0).toLocaleString() : 0} RSD
`;

    // Call AI
    const anthropic = new Anthropic();

    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 500,
      system: context,
      messages: [
        { role: 'user', content: query }
      ],
    });

    const responseText = message.content[0].type === 'text'
      ? message.content[0].text
      : 'I could not generate a response.';

    // Log the interaction
    const { data: interaction } = await supabase
      .from('ai_interactions')
      .insert({
        space_id,
        user_id: user.id,
        query_text: query,
        query_type: 'other',
        response_text: responseText,
        response_type: 'text',
        tokens_used: 1,
      })
      .select()
      .single();

    // Deduct token if not on paid plan
    if (!hasPaidAccess && hasTokens) {
      await supabase.rpc('deduct_space_tokens', { p_space_id: space_id, p_tokens: 1 });
    }

    return NextResponse.json({
      id: interaction?.id,
      response: responseText,
    });
  } catch (error) {
    console.error('Error in Cofi API:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
