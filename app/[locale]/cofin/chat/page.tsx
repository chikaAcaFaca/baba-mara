import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { ChatInterface } from '@/components/cofin/ChatInterface';

interface ChatPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Cofin');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/signin?redirect=/cofin/chat`);
  }

  // Get user's space membership
  const { data: membership } = await supabase
    .from('space_members')
    .select(`
      *,
      shared_spaces (
        id,
        name,
        space_type,
        space_members (
          id,
          user_id,
          display_name,
          heart_color,
          is_active,
          users (
            id,
            email,
            full_name,
            avatar_url
          )
        )
      )
    `)
    .eq('user_id', user.id)
    .eq('is_active', true)
    .single();

  if (!membership) {
    redirect(`/${locale}/cofin/onboarding`);
  }

  const space = membership.shared_spaces;
  const otherMember = space.space_members?.find(
    (m: { user_id: string }) => m.user_id !== user.id
  );

  // Get messages (initial load)
  const { data: messages } = await supabase
    .from('messages')
    .select(`
      *,
      sender:users!messages_sender_id_fkey (
        id,
        email,
        full_name,
        avatar_url
      )
    `)
    .eq('space_id', space.id)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(50);

  // Reverse to show oldest first
  const orderedMessages = messages?.reverse() || [];

  return (
    <div className="h-[calc(100vh-64px)] md:h-screen flex flex-col">
      {/* Chat header */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
            {otherMember?.users?.avatar_url ? (
              <img
                src={otherMember.users.avatar_url}
                alt=""
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <span className="text-lg">
                {otherMember?.heart_color === 'blue' ? '💙' : '💛'}
              </span>
            )}
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">
              {otherMember?.display_name || otherMember?.users?.full_name || t('chat.partner')}
            </h2>
            <p className="text-sm text-gray-500">{space.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl">
            {membership.heart_color === 'blue' ? '💙' : '💛'}
          </span>
        </div>
      </div>

      {/* Chat interface */}
      <ChatInterface
        spaceId={space.id}
        userId={user.id}
        userHeartColor={membership.heart_color}
        initialMessages={orderedMessages}
        locale={locale}
      />
    </div>
  );
}
