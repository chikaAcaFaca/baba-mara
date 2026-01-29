'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import type { AIInteraction } from '@/lib/cofin/types';
import { PaperAirplaneIcon, SparklesIcon } from '@heroicons/react/24/solid';

interface CofiAssistantProps {
  spaceId: string;
  userId: string;
  hasAccess: boolean;
  recentInteractions: AIInteraction[];
  locale: string;
}

export function CofiAssistant({
  spaceId,
  userId,
  hasAccess,
  recentInteractions,
  locale,
}: CofiAssistantProps) {
  const t = useTranslations('Cofin.cofi');
  const supabase = createClient();

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [interactions, setInteractions] = useState(recentInteractions);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [interactions]);

  const exampleQueries = [
    t('examples.expense'),
    t('examples.schedule'),
    t('examples.summary'),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || !hasAccess || loading) return;

    const queryText = query.trim();
    setQuery('');
    setLoading(true);
    setError(null);

    // Add optimistic query to UI
    const optimisticInteraction: AIInteraction = {
      id: `temp-${Date.now()}`,
      space_id: spaceId,
      user_id: userId,
      query_text: queryText,
      query_type: null,
      response_text: null,
      response_type: 'text',
      context_message_ids: null,
      context_event_ids: null,
      context_expense_ids: null,
      tokens_used: 0,
      created_at: new Date().toISOString(),
    };

    setInteractions((prev) => [...prev, optimisticInteraction]);

    try {
      // Call the AI API
      const response = await fetch('/api/cofin/cofi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          space_id: spaceId,
          query: queryText,
          locale,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      // Update the optimistic interaction with real response
      setInteractions((prev) =>
        prev.map((i) =>
          i.id === optimisticInteraction.id
            ? { ...i, id: data.id, response_text: data.response }
            : i
        )
      );
    } catch (err) {
      console.error('Error querying Cofi:', err);
      setError('Failed to get response. Please try again.');
      // Remove the optimistic interaction on error
      setInteractions((prev) => prev.filter((i) => i.id !== optimisticInteraction.id));
    } finally {
      setLoading(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setQuery(example);
  };

  if (!hasAccess) {
    return (
      <div className="bg-white rounded-xl shadow-sm border p-6 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <SparklesIcon className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('noAccess.title')}</h3>
        <p className="text-gray-600 mb-4">{t('noAccess.message')}</p>
        <button className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
          {t('noAccess.action')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-280px)] min-h-[400px]">
      {/* Disclaimer */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 text-sm text-green-700">
        {t('disclaimer')}
      </div>

      {/* Chat history */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {interactions.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">🤖</span>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('askCofi')}</h3>
            <p className="text-gray-600 mb-6">{t('examples.title')}</p>
            <div className="space-y-2 max-w-sm mx-auto">
              {exampleQueries.map((example, i) => (
                <button
                  key={i}
                  onClick={() => handleExampleClick(example)}
                  className="w-full text-left px-4 py-3 bg-gray-50 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  "{example}"
                </button>
              ))}
            </div>
          </div>
        ) : (
          interactions.map((interaction) => (
            <div key={interaction.id} className="space-y-3">
              {/* User query */}
              <div className="flex justify-end">
                <div className="max-w-[80%] bg-green-600 text-white rounded-2xl rounded-br-sm px-4 py-2.5">
                  <p className="text-sm">{interaction.query_text}</p>
                </div>
              </div>

              {/* AI response */}
              {interaction.response_text ? (
                <div className="flex justify-start">
                  <div className="max-w-[80%] bg-white border rounded-2xl rounded-bl-sm px-4 py-2.5">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm">🤖</span>
                      <span className="text-xs font-medium text-gray-500">Cofi</span>
                    </div>
                    <p className="text-sm text-gray-900 whitespace-pre-wrap">
                      {interaction.response_text}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex justify-start">
                  <div className="max-w-[80%] bg-white border rounded-2xl rounded-bl-sm px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">🤖</span>
                      <span className="text-xs text-gray-500">Thinking...</span>
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('placeholder')}
          disabled={loading}
          className="flex-1 px-4 py-2.5 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!query.trim() || loading}
          className="p-2.5 bg-green-600 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-700 transition-colors"
        >
          <PaperAirplaneIcon className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
