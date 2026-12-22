import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Input, Button, Badge, Empty, Spin, App } from 'antd';
import { Send, CheckCheck, Check, MessageSquare, Wifi, WifiOff } from 'lucide-react';
import { api, extractErrorMessage, resolveMediaUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { formatDateTime } from '../../utils/format';

export function ChatPanel({ initialConversationId = null }) {
  const { user } = useAuth();
  const socketCtx = useSocket();
  const socket = socketCtx?.socket;
  const connected = socketCtx?.connected;
  const { message: toast } = App.useApp();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(initialConversationId);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [typingUser, setTypingUser] = useState('');
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/chat/conversations');
      const list = data.conversations || [];
      setConversations(list);
      if (!activeId && !initialConversationId && list.length > 0) {
        setActiveId(list[0]._id);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoadingList(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialConversationId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (initialConversationId) setActiveId(initialConversationId);
  }, [initialConversationId]);

  // Load messages for active conversation & join socket room
  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    setLoadingMsgs(true);
    setTypingUser('');

    api
      .get(`/chat/conversations/${activeId}/messages`)
      .then(({ data }) => {
        if (!cancelled) setMessages(data.messages || []);
      })
      .catch((err) => {
        if (!cancelled) toast.error(extractErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingMsgs(false);
      });

    api.patch(`/chat/conversations/${activeId}/read`).catch(() => {});
    setConversations((prev) =>
      prev.map((c) => {
        if (c._id !== activeId) return c;
        return user?.role === 'owner' ? { ...c, unreadOwner: 0 } : { ...c, unreadTenant: 0 };
      })
    );

    if (socket) {
      socket.emit('join_conversation', { conversationId: activeId });
      socket.emit('mark_read', { conversationId: activeId });
    }

    return () => {
      cancelled = true;
      if (socket) socket.emit('leave_conversation', { conversationId: activeId });
    };
  }, [activeId, socket, toast, user?.role]);

  // Real-time Socket listeners
  useEffect(() => {
    if (!socket) return;

    const onNewMessage = ({ conversationId, message }) => {
      if (conversationId === activeId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        if (message.sender?._id !== user?._id) {
          socket.emit('mark_read', { conversationId });
        }
      }
      loadConversations();
    };

    const onConversationUpdated = () => {
      loadConversations();
    };

    const onTyping = ({ conversationId, userId, fullName }) => {
      if (conversationId === activeId && userId !== user?._id) {
        setTypingUser(fullName || 'Someone');
      }
    };

    const onStopTyping = ({ conversationId }) => {
      if (conversationId === activeId) setTypingUser('');
    };

    const onMessagesRead = ({ conversationId, readAt }) => {
      if (conversationId === activeId) {
        setMessages((prev) =>
          prev.map((m) => (m.readAt ? m : { ...m, readAt: readAt || new Date().toISOString() }))
        );
      }
    };

    socket.on('new_message', onNewMessage);
    socket.on('conversation_updated', onConversationUpdated);
    socket.on('typing', onTyping);
    socket.on('stop_typing', onStopTyping);
    socket.on('messages_read', onMessagesRead);

    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('conversation_updated', onConversationUpdated);
      socket.off('typing', onTyping);
      socket.off('stop_typing', onStopTyping);
      socket.off('messages_read', onMessagesRead);
    };
  }, [socket, activeId, user?._id, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const handleTyping = (val) => {
    setDraft(val);
    if (!socket || !activeId) return;
    socket.emit('typing', { conversationId: activeId });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      socket.emit('stop_typing', { conversationId: activeId });
    }, 1200);
  };

  const handleSend = async () => {
    const clean = draft.trim();
    if (!clean || !activeId) return;
    setSending(true);
    setDraft('');
    if (socket && connected) {
      socket.emit('stop_typing', { conversationId: activeId });
      socket.emit('send_message', { conversationId: activeId, text: clean }, (resp) => {
        setSending(false);
        if (!resp?.ok) {
          toast.error(resp?.error || 'Could not send message.');
          setDraft(clean);
        } else if (resp.message) {
          setMessages((prev) =>
            prev.some((m) => m._id === resp.message._id) ? prev : [...prev, resp.message]
          );
          loadConversations();
        }
      });
    } else {
      try {
        const { data } = await api.post(`/chat/conversations/${activeId}/messages`, {
          text: clean,
        });
        setMessages((prev) =>
          prev.some((m) => m._id === data.message._id) ? prev : [...prev, data.message]
        );
        loadConversations();
      } catch (err) {
        toast.error(extractErrorMessage(err));
        setDraft(clean);
      } finally {
        setSending(false);
      }
    }
  };

  const activeConv = conversations.find((c) => c._id === activeId);
  const otherParty = (conv) => {
    if (!conv || !user) return null;
    return conv.tenant?._id === user._id ? conv.owner : conv.tenant;
  };
  const getUnread = (conv) => {
    if (!conv || !user) return 0;
    return conv.tenant?._id === user._id ? conv.unreadTenant : conv.unreadOwner;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
      {/* Conversation List */}
      <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="font-display font-bold text-[#0f2942] flex items-center gap-2 text-sm">
            <MessageSquare size={16} className="text-teal-600" />
            Conversations ({conversations.length})
          </h3>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              connected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
            }`}
          >
            {connected ? <Wifi size={11} /> : <WifiOff size={11} />}
            {connected ? 'Live' : 'Sync'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[260px] lg:max-h-[480px]">
          {loadingList ? (
            <div className="p-8 text-center"><Spin /></div>
          ) : conversations.length === 0 ? (
            <div className="p-8">
              <Empty description="No conversations yet. Start a chat from any property details page." />
            </div>
          ) : (
            conversations.map((conv) => {
              const peer = otherParty(conv);
              const unread = getUnread(conv);
              const isSelected = conv._id === activeId;
              return (
                <button
                  key={conv._id}
                  onClick={() => setActiveId(conv._id)}
                  className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                    isSelected ? 'bg-teal-50/80 border-l-3 border-teal-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={resolveMediaUrl(conv.property?.images?.[0]?.url)}
                    alt=""
                    className="w-11 h-11 rounded-lg object-cover shrink-0 bg-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#0f2942] truncate">
                        {peer?.fullName || 'User'}
                      </span>
                      {unread > 0 && <Badge count={unread} color="#0d9488" size="small" />}
                    </div>
                    <div className="text-[11px] font-medium text-teal-700 truncate">
                      {conv.property?.title || 'Property'}
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {conv.lastMessage || 'No messages yet'}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Pane */}
      <div className="lg:col-span-8 flex flex-col bg-slate-50/50">
        {!activeConv ? (
          <div className="flex-1 flex items-center justify-center p-10">
            <Empty description="Select a conversation to start messaging" />
          </div>
        ) : (
          <>
            <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display font-bold text-[#0f2942] truncate">
                  {otherParty(activeConv)?.fullName}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {activeConv.property?.title} • {activeConv.property?.city}
                </div>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-medium capitalize">
                {otherParty(activeConv)?.role}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px]">
              {loadingMsgs ? (
                <div className="py-12 text-center"><Spin /></div>
              ) : messages.length === 0 ? (
                <div className="text-center text-sm text-slate-400 py-12">
                  Send your first message to begin the conversation.
                </div>
              ) : (
                messages.map((m) => {
                  const mine = (m.sender?._id || m.sender) === user?._id;
                  return (
                    <div
                      key={m._id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] px-4 py-2.5 rounded-2xl shadow-2xs text-sm ${
                          mine
                            ? 'bg-[#0f2942] text-white rounded-br-sm'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{m.text}</p>
                        <div
                          className={`mt-1 flex items-center gap-1 text-[10px] ${
                            mine ? 'text-slate-300 justify-end' : 'text-slate-400'
                          }`}
                        >
                          <span>{formatDateTime(m.createdAt)}</span>
                          {mine && (m.readAt ? <CheckCheck size={12} className="text-teal-300" /> : <Check size={12} />)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {typingUser && (
                <div className="text-xs italic text-teal-600 pl-2">
                  {typingUser} is typing…
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
              <Input
                value={draft}
                onChange={(e) => handleTyping(e.target.value)}
                onPressEnter={handleSend}
                placeholder="Type your message…"
                size="large"
                disabled={sending}
              />
              <Button
                type="primary"
                size="large"
                icon={<Send size={16} />}
                loading={sending}
                onClick={handleSend}
                className="!bg-[#0d9488] hover:!bg-[#0f766e]"
              >
                Send
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
