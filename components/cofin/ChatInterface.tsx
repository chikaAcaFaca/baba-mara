'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import type { Message, AgreementStatus, HeartColor } from '@/lib/cofin/types';
import { PaperAirplaneIcon, PhotoIcon, MicrophoneIcon } from '@heroicons/react/24/solid';

interface ChatInterfaceProps {
  spaceId: string;
  userId: string;
  userHeartColor: HeartColor;
  initialMessages: (Message & { sender?: { id: string; full_name: string | null; avatar_url: string | null } })[];
  locale: string;
}

const HEART_EMOJI: Record<AgreementStatus, string> = {
  none: '🤍',
  blue_confirmed: '💙',
  yellow_confirmed: '💛',
  agreed: '💚',
};

export function ChatInterface({
  spaceId,
  userId,
  userHeartColor,
  initialMessages,
  locale,
}: ChatInterfaceProps) {
  const t = useTranslations('Cofin.chat');
  const supabase = createClient();

  const [messages, setMessages] = useState(initialMessages);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Subscribe to real-time updates
  useEffect(() => {
    const channel = supabase
      .channel(`chat:${spaceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `space_id=eq.${spaceId}`,
        },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            // Fetch the full message with sender info
            const { data } = await supabase
              .from('messages')
              .select('*, sender:users!messages_sender_id_fkey(id, full_name, avatar_url)')
              .eq('id', payload.new.id)
              .single();

            if (data) {
              setMessages((prev) => [...prev, data]);
            }
          } else if (payload.eventType === 'UPDATE') {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === payload.new.id ? { ...msg, ...payload.new } : msg
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [spaceId, supabase]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    const messageContent = newMessage.trim();
    setNewMessage('');

    try {
      const { error } = await supabase.from('messages').insert({
        space_id: spaceId,
        sender_id: userId,
        message_type: 'text',
        content: messageContent,
        agreement_status: 'none',
      });

      if (error) throw error;
    } catch (err) {
      console.error('Error sending message:', err);
      setNewMessage(messageContent); // Restore message on error
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleConfirmMessage = async (messageId: string, currentStatus: AgreementStatus) => {
    // Determine if user can confirm
    const canConfirm =
      currentStatus === 'none' ||
      (currentStatus === 'blue_confirmed' && userHeartColor === 'yellow') ||
      (currentStatus === 'yellow_confirmed' && userHeartColor === 'blue');

    if (!canConfirm) return;

    try {
      // Call the database function to handle confirmation
      const { data, error } = await supabase.rpc('confirm_message', {
        p_message_id: messageId,
        p_user_id: userId,
      });

      if (error) throw error;

      // Update local state
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, agreement_status: data } : msg
        )
      );
    } catch (err) {
      console.error('Error confirming message:', err);
    }
  };

  const getHeartTooltip = (status: AgreementStatus, isMine: boolean): string => {
    if (status === 'agreed') return t('hearts.agreed');
    if (status === 'none') return isMine ? t('hearts.empty') : t('hearts.yourTurn');
    if (
      (status === 'blue_confirmed' && userHeartColor === 'yellow') ||
      (status === 'yellow_confirmed' && userHeartColor === 'blue')
    ) {
      return t('hearts.yourTurn');
    }
    return t('hearts.waiting');
  };

  const canConfirm = (status: AgreementStatus): boolean => {
    if (status === 'agreed') return false;
    if (status === 'none') return true;
    if (status === 'blue_confirmed' && userHeartColor === 'yellow') return true;
    if (status === 'yellow_confirmed' && userHeartColor === 'blue') return true;
    return false;
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return t('today') || 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString(locale, { weekday: 'long', month: 'short', day: 'numeric' });
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: typeof messages }[] = [];
  let currentDate = '';

  messages.forEach((msg) => {
    const msgDate = new Date(msg.created_at).toDateString();
    if (msgDate !== currentDate) {
      currentDate = msgDate;
      groupedMessages.push({ date: msg.created_at, messages: [msg] });
    } else {
      groupedMessages[groupedMessages.length - 1].messages.push(msg);
    }
  });

  return (
    <div className="flex flex-col h-full">
      {/* Messages container */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {groupedMessages.map((group, groupIndex) => (
          <div key={groupIndex}>
            {/* Date divider */}
            <div className="flex items-center justify-center my-4">
              <span className="bg-gray-100 px-3 py-1 rounded-full text-xs text-gray-500">
                {formatDate(group.date)}
              </span>
            </div>

            {/* Messages for this date */}
            <div className="space-y-3">
              {group.messages.map((message) => {
                const isMine = message.sender_id === userId;

                return (
                  <div
                    key={message.id}
                    className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] ${
                        isMine ? 'order-2' : 'order-1'
                      }`}
                    >
                      {/* Message bubble */}
                      <div
                        className={`rounded-2xl px-4 py-2.5 ${
                          isMine
                            ? 'bg-green-600 text-white rounded-br-sm'
                            : 'bg-white border rounded-bl-sm'
                        }`}
                      >
                        {message.message_type === 'text' && (
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        )}
                        {message.message_type === 'image' && message.media_url && (
                          <img
                            src={message.media_url}
                            alt="Shared image"
                            className="max-w-full rounded-lg"
                          />
                        )}
                        {message.message_type === 'voice' && (
                          <div className="flex items-center gap-2">
                            <MicrophoneIcon className="w-4 h-4" />
                            <span className="text-sm">Voice message</span>
                            {message.media_duration && (
                              <span className="text-xs opacity-70">
                                {message.media_duration}s
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Time and agreement button */}
                      <div
                        className={`flex items-center gap-2 mt-1 ${
                          isMine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <span className="text-xs text-gray-400">
                          {formatTime(message.created_at)}
                        </span>

                        {/* Heart button for agreement */}
                        <button
                          onClick={() => handleConfirmMessage(message.id, message.agreement_status)}
                          disabled={!canConfirm(message.agreement_status)}
                          className={`text-lg transition-transform hover:scale-110 ${
                            canConfirm(message.agreement_status) ? 'cursor-pointer' : 'cursor-default'
                          }`}
                          title={getHeartTooltip(message.agreement_status, isMine)}
                        >
                          {HEART_EMOJI[message.agreement_status]}
                        </button>

                        {/* Agreement status text */}
                        {message.agreement_status === 'agreed' && (
                          <span className="text-xs text-green-600 font-medium">
                            {t('agreementStatus.agreed')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="border-t bg-white px-4 py-3">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          {/* Attachment buttons */}
          <button
            type="button"
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title={t('attachImage')}
          >
            <PhotoIcon className="w-6 h-6" />
          </button>
          <button
            type="button"
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
            title={t('voiceMessage')}
          >
            <MicrophoneIcon className="w-6 h-6" />
          </button>

          {/* Text input */}
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={t('placeholder')}
            className="flex-1 px-4 py-2.5 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />

          {/* Send button */}
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="p-2.5 bg-green-600 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-700 transition-colors"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
