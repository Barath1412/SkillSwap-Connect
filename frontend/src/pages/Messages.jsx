import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Send, 
  ArrowLeft, 
  MessageSquare, 
  RefreshCw, 
  AlertCircle, 
  Check, 
  CheckCheck, 
  Clock, 
  Search,
  User,
  Shield,
  Layers
} from 'lucide-react';
import { api } from '../lib/api';
import { Button, Input, Avatar, Badge, Skeleton, EmptyState, ErrorState, useToast } from '../components/ui';

export default function Messages({ token, user, setView, initialConversation }) {
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(initialConversation || null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [errorConversations, setErrorConversations] = useState(null);

  // Mobile navigation state
  const [showThreadMobile, setShowThreadMobile] = useState(false);

  const messagesEndRef = useRef(null);
  const isTabVisibleRef = useRef(true);

  // Tab visibility listener to pause polling when tab is hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      isTabVisibleRef.current = document.visibilityState === 'visible';
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Handle deep-link initial conversation
  useEffect(() => {
    if (initialConversation) {
      setSelectedConversation(initialConversation);
      setShowThreadMobile(true);
    }
  }, [initialConversation]);

  // Fetch conversation list
  const fetchConversations = useCallback(async (silent = false) => {
    if (!token) return;
    try {
      if (!silent) setLoadingConversations(true);
      setErrorConversations(null);

      const data = await api('/api/messages/conversations', { token });
      const items = data.conversations || data.items || [];
      setConversations(items);

      // Auto-select first conversation if none selected
      if (!selectedConversation && items.length > 0 && !initialConversation) {
        setSelectedConversation(items[0]);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
      if (!silent) setErrorConversations(err.message || 'Failed to load conversations');
    } finally {
      if (!silent) setLoadingConversations(false);
    }
  }, [token, selectedConversation, initialConversation]);

  // Fetch thread messages
  const fetchMessages = useCallback(async (convId, silent = false) => {
    if (!token || !convId) return;
    try {
      if (!silent) setLoadingMessages(true);

      const data = await api(`/api/messages/conversation/${convId}/messages`, { token });
      const msgList = data.messages || [];

      setMessages(msgList);
    } catch (err) {
      console.error('Error fetching messages:', err);
      if (!silent) toast.error('Failed to load message thread');
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, [token, toast]);

  // Mark conversation thread as read
  const markThreadAsRead = useCallback(async (convId) => {
    if (!token || !convId) return;
    try {
      await api(`/api/messages/conversation/${convId}/read`, {
        method: 'PATCH',
        token
      });

      // Update local unreadCount in conversations list
      setConversations((prev) =>
        prev.map((c) => (c._id === convId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      console.error('Error marking thread as read:', err);
    }
  }, [token]);

  // Initial load
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // When selectedConversation changes, fetch messages & mark read
  useEffect(() => {
    if (selectedConversation && selectedConversation._id) {
      fetchMessages(selectedConversation._id);
      markThreadAsRead(selectedConversation._id);
    }
  }, [selectedConversation, fetchMessages, markThreadAsRead]);

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Polling timers: Conversation list every 15s, Active thread every 5s
  useEffect(() => {
    const listTimer = setInterval(() => {
      if (isTabVisibleRef.current) {
        fetchConversations(true);
      }
    }, 15000);

    const threadTimer = setInterval(() => {
      if (isTabVisibleRef.current && selectedConversation?._id) {
        fetchMessages(selectedConversation._id, true);
      }
    }, 5000);

    return () => {
      clearInterval(listTimer);
      clearInterval(threadTimer);
    };
  }, [selectedConversation, fetchConversations, fetchMessages]);

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    setShowThreadMobile(true);
  };

  // Optimistic Message Send with Retry State
  const handleSendMessage = async (e, retryMessage = null) => {
    if (e) e.preventDefault();

    const textToSend = retryMessage ? retryMessage.content : messageText.trim();
    if (!textToSend || !selectedConversation?._id) return;

    const tempId = retryMessage ? retryMessage._id : `temp-${Date.now()}`;

    // Optimistically add message
    const tempMsg = {
      _id: tempId,
      conversation: selectedConversation._id,
      sender: {
        _id: user?.id || 'me',
        name: user?.name || 'Me',
        avatar: user?.avatar
      },
      content: textToSend,
      createdAt: new Date().toISOString(),
      status: 'sending'
    };

    if (!retryMessage) {
      setMessageText('');
      setMessages((prev) => [...prev, tempMsg]);
    } else {
      setMessages((prev) =>
        prev.map((m) => (m._id === tempId ? { ...tempMsg, status: 'sending' } : m))
      );
    }

    try {
      const res = await api(`/api/messages/conversation/${selectedConversation._id}/messages`, {
        method: 'POST',
        token,
        body: {
          conversationId: selectedConversation._id,
          content: textToSend
        }
      });

      const confirmedMsg = res.message || res;
      confirmedMsg.status = 'sent';

      // Replace temp message with server confirmed message
      setMessages((prev) =>
        prev.map((m) => (m._id === tempId ? confirmedMsg : m))
      );

      // Refresh conversations list to update lastMessage preview
      fetchConversations(true);
    } catch (err) {
      console.error('Failed to send message:', err);
      toast.error('Failed to send message');

      // Set status to failed on failure
      setMessages((prev) =>
        prev.map((m) => (m._id === tempId ? { ...tempMsg, status: 'failed' } : m))
      );
    }
  };

  if (!token) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <EmptyState
          icon={MessageSquare}
          title="Authentication Required"
          description="Please log in to access your messaging inbox and communicate with other skill swappers."
          action={
            <Button variant="primary" onClick={() => setView?.('login')}>
              Log In Now
            </Button>
          }
        />
      </div>
    );
  }

  const activeOtherParticipant = selectedConversation?.otherParticipant || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 h-[calc(100vh-100px)] min-h-[550px]">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 h-full flex overflow-hidden">
        
        {/* LEFT PANE: Conversation List */}
        <div
          className={`w-full md:w-80 lg:w-96 border-r border-gray-100 flex flex-col ${
            showThreadMobile ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Header */}
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600" />
              <span>Messages</span>
            </h2>
            <Button
              variant="ghost"
              size="sm"
              icon={RefreshCw}
              onClick={() => fetchConversations()}
              title="Refresh inbox"
            />
          </div>

          {/* Conversations Scroll Area */}
          <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
            {errorConversations ? (
              <ErrorState
                title="Error"
                description={errorConversations}
                onRetry={() => fetchConversations()}
              />
            ) : loadingConversations ? (
              <div className="p-4 space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton variant="circular" width="40px" height="40px" />
                    <div className="flex-1 space-y-2">
                      <Skeleton width="60%" height="16px" />
                      <Skeleton width="90%" height="12px" />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No conversations"
                description="Start a chat from any service listing or deal proposal."
              />
            ) : (
              conversations.map((conv) => {
                const partner = conv.otherParticipant || {};
                const isSelected = selectedConversation?._id === conv._id;
                const lastMsg = conv.lastMessage;
                const unread = conv.unreadCount || 0;

                return (
                  <button
                    key={conv._id}
                    onClick={() => handleSelectConversation(conv)}
                    className={`w-full p-4 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70 border-l-4 border-blue-600' : 'hover:bg-gray-50/80'
                    }`}
                  >
                    <Avatar
                      name={partner.name || conv.title}
                      src={partner.avatar}
                      size="md"
                      status="online"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="text-sm font-bold text-gray-900 truncate">
                          {partner.name || conv.title || 'Conversation'}
                        </h4>
                        {conv.lastMessageAt && (
                          <span className="text-[10px] text-gray-400">
                            {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-500 truncate leading-tight">
                        {lastMsg?.content || conv.title || 'Click to view message thread'}
                      </p>
                    </div>

                    {unread > 0 && (
                      <span className="bg-blue-600 text-white text-[10px] rounded-full h-5 min-w-[20px] px-1 flex items-center justify-center font-bold shrink-0 self-center">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANE: Active Thread */}
        <div
          className={`flex-1 flex flex-col ${
            !showThreadMobile ? 'hidden md:flex' : 'flex'
          }`}
        >
          {selectedConversation ? (
            <>
              {/* Thread Header Bar */}
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  {/* Mobile Back Button */}
                  <button
                    onClick={() => setShowThreadMobile(false)}
                    className="md:hidden p-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <Avatar
                    name={activeOtherParticipant.name || selectedConversation.title}
                    src={activeOtherParticipant.avatar}
                    size="md"
                    status="online"
                  />
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm sm:text-base">
                      {activeOtherParticipant.name || selectedConversation.title || 'Chat Thread'}
                    </h3>
                    <p className="text-xs text-gray-400">
                      {selectedConversation.title ? selectedConversation.title : 'Direct Messaging'}
                    </p>
                  </div>
                </div>

                {activeOtherParticipant._id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={User}
                    onClick={() => setView?.('user-profile', { userId: activeOtherParticipant._id })}
                  >
                    View Profile
                  </Button>
                )}
              </div>

              {/* Thread Message History Scroll Area */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/40">
                {loadingMessages ? (
                  <div className="space-y-4 p-4">
                    <Skeleton height="50px" width="60%" className="rounded-2xl" />
                    <Skeleton height="50px" width="50%" className="rounded-2xl ml-auto" />
                    <Skeleton height="50px" width="70%" className="rounded-2xl" />
                  </div>
                ) : messages.length === 0 ? (
                  <EmptyState
                    icon={MessageSquare}
                    title="No messages yet"
                    description="Send a message below to start the conversation!"
                  />
                ) : (
                  messages.map((msg) => {
                    const isMyMessage = (msg.sender?._id || msg.sender?.id || msg.sender) === user?.id || (typeof msg.sender === 'string' && msg.sender === user?.id);

                    return (
                      <div
                        key={msg._id}
                        className={`flex flex-col ${isMyMessage ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] sm:max-w-[70%] p-3.5 rounded-2xl text-sm shadow-xs ${
                            isMyMessage
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-br-none'
                              : 'bg-white text-gray-900 border border-gray-100 rounded-bl-none'
                          }`}
                        >
                          <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>

                          <div
                            className={`flex items-center justify-end gap-1.5 text-[10px] mt-1 ${
                              isMyMessage ? 'text-blue-100' : 'text-gray-400'
                            }`}
                          >
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>

                            {/* Status Indicator */}
                            {isMyMessage && (
                              msg.status === 'sending' ? (
                                <Clock className="w-3 h-3 animate-pulse text-blue-200" />
                              ) : msg.status === 'failed' ? (
                                <div className="flex items-center gap-1 text-red-200">
                                  <AlertCircle className="w-3 h-3 text-red-300" />
                                  <span>Failed</span>
                                </div>
                              ) : (
                                <CheckCheck className="w-3 h-3 text-blue-200" />
                              )
                            )}
                          </div>
                        </div>

                        {/* Failed Retry Trigger */}
                        {isMyMessage && msg.status === 'failed' && (
                          <button
                            onClick={(e) => handleSendMessage(e, msg)}
                            className="text-xs font-bold text-red-600 hover:underline mt-1 flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" /> Retry sending
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Thread Message Input Footer */}
              <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-100 flex items-center gap-3">
                <Input
                  placeholder="Type a message..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="flex-1 py-2.5 text-sm"
                />
                <Button
                  type="submit"
                  variant="primary"
                  icon={Send}
                  disabled={!messageText.trim()}
                >
                  Send
                </Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 text-center">
              <EmptyState
                icon={MessageSquare}
                title="Select a Conversation"
                description="Choose a message thread from the left menu to start chatting."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
