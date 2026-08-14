import { useState, useRef, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  MessageSquare,
  Send,
  Check,
  CheckCheck
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Avatar from '../../components/common/Avatar';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as messagesApi from '../../api/messages';
import { useAuth } from '../../contexts/AuthContext';
import { extractArray } from '../../utils/extract';

export default function ChatPage() {
  const { conversationId } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConversationId, setSelectedConversationId] = useState(null);
  const [highlightMessageId, setHighlightMessageId] = useState(null);
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // ── Conversations list ──────────────────────────────────────────────────────
  const {
    data: conversationsData,
    isLoading: conversationsLoading,
    isError: conversationsError,
  } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => messagesApi.getConversations(),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });

  const conversations = extractArray(conversationsData);

  const messageIdFromUrl = new URLSearchParams(location.search).get('message_id');

  useEffect(() => {
    if (conversationId) {
      setSelectedConversationId(String(conversationId));
    }
  }, [conversationId]);

  useEffect(() => {
    setHighlightMessageId(messageIdFromUrl ? String(messageIdFromUrl) : null);
  }, [messageIdFromUrl]);

  // ── Messages for the selected conversation ──────────────────────────────────
  const {
    data: chatData,
    isLoading: chatLoading,
    isError: chatError,
  } = useQuery({
    queryKey: ['conversation-messages', selectedConversationId],
    queryFn: () => messagesApi.getMessages(selectedConversationId),
    enabled: !!selectedConversationId,
    staleTime: 10_000,
    refetchInterval: 10_000,
  });

  const messages = extractArray(chatData);

  // ── Mark as read when conversation is selected ──────────────────────────────
  useEffect(() => {
    if (!selectedConversationId) return;
    messagesApi.markConversationAsRead(selectedConversationId).catch(() => {});
    // Update unread badge immediately in cache
    queryClient.setQueryData(['conversations'], (old) => {
      if (!old) return old;
      const body = old?.data;
      if (!body || !Array.isArray(body.data)) return old;
      return {
        ...old,
        data: {
          ...body,
          data: body.data.map((c) =>
            String(c.id) === String(selectedConversationId) ? { ...c, unread_count: 0 } : c
          ),
        },
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConversationId]);

  // ── Auto-scroll to newest message ───────────────────────────────────────────
  useEffect(() => {
    if (highlightMessageId) {
      const element = document.getElementById(`message-${highlightMessageId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, highlightMessageId]);

  // ── Send message ────────────────────────────────────────────────────────────
  const sendMutation = useMutation({
    mutationFn: (msg) =>
      messagesApi.sendMessage(selectedConversationId, { body: msg, message_type: 'text' }),
    onMutate: async (newBody) => {
      // Optimistic update — add message immediately
      const queryKey = ['conversation-messages', selectedConversationId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      const tempMsg = {
        id: `temp-${Date.now()}`,
        sender_id: user?.id,
        sender_user_id: user?.id,
        body: newBody,
        message_type: 'text',
        read_at: null,
        created_at: new Date().toISOString(),
        sender: { id: user?.id, name: user?.name, avatar_url: null },
      };
      queryClient.setQueryData(queryKey, (old) => {
        if (!old) return old;
        const body = old?.data;
        if (body && Array.isArray(body.data)) {
          return { ...old, data: { ...body, data: [...body.data, tempMsg] } };
        }
        if (body && Array.isArray(body)) {
          return { ...old, data: [...body, tempMsg] };
        }
        return old;
      });
      return { previous };
    },
    onError: (err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['conversation-messages', selectedConversationId], context.previous);
      }
      toast.error(err?.response?.data?.message || 'Failed to send message');
    },
    onSuccess: () => {
      // Refetch to get the real persisted message
      queryClient.invalidateQueries({ queryKey: ['conversation-messages', selectedConversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setMessage('');
      inputRef.current?.focus();
    },
  });

  const handleSend = useCallback(() => {
    const trimmed = message.trim();
    if (!trimmed || sendMutation.isPending) return;
    sendMutation.mutate(trimmed);
  }, [message, sendMutation]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  const selectedConversation = conversations.find((c) => String(c.id) === String(selectedConversationId));

  const getOtherParticipant = (conversation) => {
    if (!conversation?.participants?.length) return {};
    return conversation.participants.find((p) => p.id !== user?.id) || conversation.participants[0] || {};
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Communicate with your mentors and mentees"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[600px]">
        {/* Conversation list */}
        <div className="lg:col-span-1">
          <Card padding="none" className="h-full overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Conversations</h2>
            </div>

            {conversationsError ? (
              <div className="p-4">
                <ErrorState
                  title="Failed to load conversations"
                  onRetry={() => queryClient.invalidateQueries({ queryKey: ['conversations'] })}
                />
              </div>
            ) : conversationsLoading ? (
              <div className="p-4"><LoadingSkeleton rows={3} /></div>
            ) : conversations.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No conversations"
                description="Your active chats will appear here once you have a confirmed booking."
              />
            ) : (
              <div className="overflow-y-auto max-h-[540px] divide-y divide-gray-100 dark:divide-gray-700">
                {conversations.map((conversation) => {
                  const otherParty = getOtherParticipant(conversation);
                  const isActive = conversation.id === selectedConversationId;
                  const isUnread = (conversation.unread_count ?? 0) > 0;
                  return (
                    <button
                      key={conversation.id}
                      onClick={() => {
                        setSelectedConversationId(conversation.id);
                        setHighlightMessageId(null);
                      }}
                      className={`w-full flex items-center gap-3 p-4 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-900/20'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                      }`}
                    >
                      <Avatar
                        src={otherParty.avatar_url}
                        name={otherParty.name}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${isUnread ? 'font-bold text-gray-900 dark:text-white' : 'font-medium text-gray-900 dark:text-gray-100'}`}>
                          {otherParty.name || 'User'}
                        </p>
                        <p className={`text-xs truncate ${isUnread ? 'font-medium text-gray-800 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'}`}>
                          {conversation.last_message?.body || 'No messages yet'}
                        </p>
                      </div>
                      {isUnread && (
                        <span className="min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-blue-600 text-white text-[10px] font-bold px-1">
                          {conversation.unread_count > 9 ? '9+' : conversation.unread_count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Chat window */}
        <div className="lg:col-span-2">
          <Card padding="none" className="h-full flex flex-col overflow-hidden">
            {!selectedConversationId ? (
              <EmptyState
                icon={MessageSquare}
                title="Select a conversation"
                description={
                  conversations.length === 0
                    ? 'No conversations yet. Conversations are created when a booking is confirmed.'
                    : 'Choose a conversation from the list to start messaging.'
                }
              />
            ) : (
              <>
                {/* Header */}
                {selectedConversation && (
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
                    <Avatar
                      src={getOtherParticipant(selectedConversation).avatar_url}
                      name={getOtherParticipant(selectedConversation).name}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {getOtherParticipant(selectedConversation).name || 'User'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[400px]">
                  {chatError ? (
                    <ErrorState
                      title="Failed to load messages"
                      onRetry={() =>
                        queryClient.invalidateQueries({
                          queryKey: ['conversation-messages', selectedConversationId],
                        })
                      }
                    />
                  ) : chatLoading ? (
                    <LoadingSkeleton rows={4} />
                  ) : messages.length === 0 ? (
                    <EmptyState
                      icon={MessageSquare}
                      title="No messages yet"
                      description="Start the conversation below."
                    />
                  ) : (
                    messages.map((msg, i) => {
                      const senderId = msg.sender_id ?? msg.sender_user_id ?? msg.sender?.id;
                      const isOwn = senderId === user?.id;
                      const isRead = msg.read_at != null;
                      const isHighlighted = String(msg.id) === String(highlightMessageId);
                      return (
                        <div
                          id={msg.id ? `message-${msg.id}` : undefined}
                          key={msg.id ?? i}
                          className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-xs lg:max-w-md rounded-xl px-4 py-2.5 ${
                              isOwn
                                ? 'bg-blue-600 text-white rounded-br-sm'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-bl-sm'
                            } ${isHighlighted ? 'ring ring-blue-500 ring-offset-2' : ''}`}
                          >
                            <p className="text-sm break-words">{msg.body || msg.message}</p>
                            <div
                              className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                                isOwn ? 'text-blue-200' : 'text-gray-400 dark:text-gray-500'
                              }`}
                            >
                              <span>{formatTime(msg.created_at)}</span>
                              {isOwn && (
                                isRead
                                  ? <CheckCheck className="w-3 h-3 text-blue-200" />
                                  : <Check className="w-3 h-3 text-blue-200 opacity-70" />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                  <form
                    onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                    className="flex gap-2"
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-400 dark:focus:border-blue-400"
                    />
                    <Button
                      type="submit"
                      disabled={!message.trim() || sendMutation.isPending}
                      loading={sendMutation.isPending}
                      icon={Send}
                    >
                      Send
                    </Button>
                  </form>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
