import { MessageCircle, Send, Search, Pencil, Trash2, Check, X, Briefcase } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useUnread } from '../../context/UnreadContext';
import { useCompany } from '../../context/CompanyContext';
import { useRealtime } from '../../context/RealtimeContext';
import { formatDate, formatDateTime, formatTime, isSameDate } from '../../lib/formatDate';
import Swal from 'sweetalert2';

interface ChatSummary {
  id: string;
  partner_id?: string;
  partner_name: string;
  partner_avatar: string;
  content: string;
  last_message: string;
  last_message_time: string;
  created_at: string;
  unread_count: number;
  job_id?: string;
  job_title?: string;
  application_id?: string;
  interview_id?: string;
  partner_role?: string;
  has_application?: boolean;
}

interface Message {
  id: string;
  receiver_id?: string;
  job_id?: string | null;
  sender_id: string;
  content: string;
  created_at: string;
}

export function RecruiterMessagesPage() {
  const { user } = useAuth();
  const { refreshUnreadCount } = useUnread();
  const { selectedCompanyId, refreshKey } = useCompany();
  const { socket } = useRealtime();
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatSummary | null>(null);
  const [messageText, setMessageText] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const sendingMessageRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const chatListRequestId = useRef(0);
  const conversationRequestId = useRef(0);

  useEffect(() => {
    const requestId = ++chatListRequestId.current;
    conversationRequestId.current += 1;
    setChats([]);
    setMessages([]);
    setSelectedChat(null);
    setLoadingChats(true);
    setLoadingMessages(false);
    setError(null);

    const loadChats = async () => {
      try {
        if (!selectedCompanyId) {
          setChats([]);
          return;
        }

        const data = await api.get<ChatSummary[]>(
          `/messages?company_id=${encodeURIComponent(selectedCompanyId)}`
        );
        if (requestId !== chatListRequestId.current) return;
        setChats(data);
        if (data.length > 0) void handleSelectChat(data[0]);
      } catch (err: any) {
        if (requestId === chatListRequestId.current) setError(err.message);
      } finally {
        if (requestId === chatListRequestId.current) setLoadingChats(false);
      }
    };

    void loadChats();
    return () => {
      if (requestId === chatListRequestId.current) chatListRequestId.current += 1;
    };
  }, [selectedCompanyId, refreshKey]);

  const handleSelectChat = async (chat: ChatSummary) => {
    const requestId = ++conversationRequestId.current;
    setSelectedChat(chat);
    setEditingId(null);
    setMessages([]);
    setLoadingMessages(true);
    setError(null);
    try {
      const data = await api.get<Message[]>(`/messages/conversation/${chat.id}`);
      if (requestId !== conversationRequestId.current) return;
      setMessages(data);
      await api.put(`/messages/conversation/${chat.id}/read`);
      if (requestId !== conversationRequestId.current) return;
      setChats(prev => prev.map(c => c.id === chat.id ? { ...c, unread_count: 0 } : c));
      refreshUnreadCount();
    } catch (err: any) {
      if (requestId === conversationRequestId.current) setError(err.message);
    } finally {
      if (requestId === conversationRequestId.current) setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (!socket || !selectedCompanyId) return;

    const handleNewMessage = async (message: Message) => {
      if (!message.receiver_id) return;
      const partnerId = message.sender_id === user?.id ? message.receiver_id : message.sender_id;
      const chatId = `${partnerId}_${message.job_id || 'no-job'}`;
      const isActiveChat = selectedChat?.id === chatId;

      if (isActiveChat) {
        setMessages((current) =>
          current.some((item) => item.id === message.id) ? current : [...current, message]
        );
        if (message.receiver_id === user?.id && document.visibilityState === 'visible') {
          try {
            await api.put(`/messages/conversation/${chatId}/read`);
            refreshUnreadCount();
          } catch (error: any) {
            setError(error.message);
          }
        }
      }

      try {
        const data = await api.get<ChatSummary[]>(
          `/messages?company_id=${encodeURIComponent(selectedCompanyId)}`
        );
        setChats(data.map((chat) => (
          isActiveChat && message.receiver_id === user?.id && chat.id === chatId
            ? { ...chat, unread_count: 0 }
            : chat
        )));
      } catch (error: any) {
        setError(error.message);
      }
    };

    const handleReconnect = () => {
      void api.get<ChatSummary[]>(
        `/messages?company_id=${encodeURIComponent(selectedCompanyId)}`
      ).then(setChats).catch((error) => setError(error.message));
      if (selectedChat) void handleSelectChat(selectedChat);
    };

    socket.on('message:new', handleNewMessage);
    socket.on('connect', handleReconnect);
    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('connect', handleReconnect);
    };
  }, [socket, selectedCompanyId, selectedChat, user?.id, refreshUnreadCount]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (sendingMessageRef.current || !messageText.trim() || !selectedChat) return;
    sendingMessageRef.current = true;
    setSendingMessage(true);
    const text = messageText;
    setMessageText('');
    try {
      const sent = await api.post<Message>('/messages', {
        receiver_id: selectedChat.partner_id || selectedChat.id.split('_')[0],
        content: text,
        job_id: selectedChat.job_id,
      });
      setMessages(prev => prev.some(message => message.id === sent.id) ? prev : [...prev, sent]);
      setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, content: text, created_at: sent.created_at } : c));
    } catch (err: any) {
      setError(err.message);
      setMessageText((current) => current || text);
    } finally {
      sendingMessageRef.current = false;
      setSendingMessage(false);
    }
  };

  const handleDelete = async (msgId: string) => {
    try {
      await api.delete(`/messages/${msgId}`);
      setMessages(prev => prev.filter(m => m.id !== msgId));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleEditStart = (msg: Message) => {
    setEditingId(msg.id);
    setEditText(msg.content);
  };

  const handleEditSave = async (msgId: string) => {
    if (!editText.trim()) return;
    try {
      const updated = await api.put<Message>(`/messages/${msgId}`, { content: editText.trim() });
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, content: updated.content } : m));
      setEditingId(null);
    } catch (err: any) {
      setError(err.message);
    }
  };
 const handleDeleteChat = async (chat: ChatSummary) => {
    // Определяем текст сообщения в зависимости от типа чата
    const isJobChat = chat.job_title && chat.job_title !== 'Личный чат';
    const messageText = isJobChat
      ? `Все сообщения по вакансии "${chat.job_title}" будут удалены. Другие чаты с ${chat.partner_name} останутся.`
      : 'Это действие нельзя отменить. Все сообщения будут удалены.';

    const result = await Swal.fire({
      title: 'Удалить диалог?',
      text: messageText,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Удалить',
      cancelButtonText: 'Отмена',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      customClass: {
        popup: 'rounded-xl shadow-xl',
        title: 'text-lg font-semibold text-gray-900',
        htmlContainer: 'text-sm text-gray-600',
        confirmButton: 'bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors',
        cancelButton: 'bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-lg transition-colors ml-3',
        icon: 'border-orange-200'
      },
      buttonsStyling: false
    });

    if (!result.isConfirmed) return;

    try {
      let url = `/messages/conversation/${chat.id}`;
      if (chat.job_id && chat.job_id !== 'no-job' && chat.job_id !== 'null' && chat.job_id !== 'undefined') {
        url += `?jobId=${chat.job_id}`;
      }
      
      await api.delete(url);
      
      setChats(prev => prev.filter(c => c.id !== chat.id));
      
      if (selectedChat?.id === chat.id) {
        setSelectedChat(null);
        setMessages([]);
      }
      
      refreshUnreadCount();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredChats = chats.filter(c => c.partner_name.toLowerCase().includes(searchQuery.toLowerCase()));
  const totalUnread = chats.reduce((sum, c) => sum + Number(c.unread_count), 0);

  return (
    <div className="bg-gray-50 flex flex-col" style={{ height: '100dvh' }}>
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col flex-1 min-h-0">
        <div className="mb-6 flex-shrink-0">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Сообщения</h1>
          <p className="text-gray-600">
            Обратная связь с кандидатами
            {totalUnread > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">{totalUnread} непрочитанных</span>
            )}
          </p>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex-shrink-0">{error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
       
          <div className="lg:col-span-1 flex flex-col min-h-0">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden flex flex-col h-full">
              <div className="p-4 border-b border-gray-200 flex-shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input type="text" placeholder="Поиск чатов..." value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500" />
                </div>
              </div>
              <div className="overflow-y-auto flex-1">
                {loadingChats ? <div className="p-4 text-center text-gray-500 text-sm">Загрузка...</div>
                  : filteredChats.length === 0 ? <div className="p-4 text-center text-gray-500 text-sm">Нет чатов</div>
                  : filteredChats.map(chat => (
                    <div key={chat.id}
                      className={`relative border-b border-gray-200 group ${selectedChat?.id === chat.id ? 'bg-orange-50' : 'hover:bg-gray-50'}`}>
                      <button onClick={() => handleSelectChat(chat)}
                        className="w-full p-4 text-left transition-colors">
                        <div className="flex items-start space-x-3">
                          <img src={chat.partner_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(chat.partner_name)}&background=FF6B35&color=fff`}
                            alt={chat.partner_name} className="w-12 h-12 rounded-full flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <h3 className="font-semibold text-gray-900 truncate text-sm">{chat.partner_name}</h3>
                              {chat.unread_count > 0 && <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full flex-shrink-0">{Number(chat.unread_count)}</span>}
                            </div>
                            {chat.job_title ? (
                              <div className="flex items-center space-x-1 mb-0.5">
                                <Briefcase className="w-3 h-3 text-orange-400 flex-shrink-0" />
                                <span className="text-xs text-orange-600 truncate">{chat.job_title}</span>
                              </div>
                            ) : chat.application_id || chat.interview_id ? (
                              <div className="flex items-center space-x-1 mb-0.5">
                                <Briefcase className="w-3 h-3 text-orange-400 flex-shrink-0" />
                                <span className="text-xs text-orange-600 truncate">Вакансия</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-1 mb-0.5">
                                <Briefcase className="w-3 h-3 text-gray-400 flex-shrink-0" />
                                <span className="text-xs text-gray-500 truncate">
                                  {chat.partner_role === 'recruiter' ? 'Рекрутер' : 
                                   chat.partner_role === 'employer' ? 'Работодатель' : 
                                   chat.partner_role === 'candidate' ? 'Кандидат' : 'Личный чат'}
                                </span>
                              </div>
                            )}
                            <p className="text-sm text-gray-600 truncate">{chat.last_message || chat.content}</p>
                            
                          </div>
                        </div>
                      </button>
                      <button
                        onClick={() => handleDeleteChat(chat)}
                        className="absolute top-3 right-3 p-1 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                        title="Удалить диалог"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col min-h-0">
            {selectedChat ? (
              <div className="bg-white rounded-lg border border-gray-200 flex flex-col h-full">
                <div className="p-4 border-b border-gray-200 flex-shrink-0">
                  <div className="flex items-center space-x-3">
                    <img src={selectedChat.partner_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedChat.partner_name)}&background=FF6B35&color=fff`}
                      alt={selectedChat.partner_name} className="w-10 h-10 rounded-full" />
                    <div>
                      <h3 className="font-semibold text-gray-900">{selectedChat.partner_name}</h3>
                      {selectedChat.job_title && selectedChat.job_title !== 'Личный чат' ? (
                          <div className="flex items-center space-x-1">
                            <Briefcase className={`w-3 h-3 ${selectedChat.has_application ? 'text-green-500' : 'text-orange-400'}`} />
                            <p className={`text-xs ${selectedChat.has_application ? 'text-green-600' : 'text-orange-600'}`}>
                              {selectedChat.job_title}
                              {selectedChat.has_application && ' (отклик)'}
                            </p>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1">
                            <Briefcase className="w-3 h-3 text-gray-400" />
                            <p className="text-xs text-gray-500">Личный чат</p>
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                  {loadingMessages ? <div className="text-center text-gray-500 text-sm">Загрузка сообщений...</div>
                    : messages.map((message, index) => {
                      const isOwn = message.sender_id === user?.id;
                      const prevMessage = index > 0 ? messages[index - 1] : null;
                      const showDateSeparator = !prevMessage || !isSameDate(prevMessage.created_at, message.created_at);
                      return (
                        <div key={message.id}>
                          {showDateSeparator && (
                            <div className="flex justify-center mb-4">
                              <span className="px-3 py-1 text-xs text-gray-500 bg-gray-200 rounded-full">
                                {formatDate(message.created_at)}
                              </span>
                            </div>
                          )}
                          <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} group`}>
                            <div className="flex flex-col items-end max-w-md">
                              {editingId === message.id ? (
                                <div className="w-full">
                                  <textarea value={editText} onChange={e => setEditText(e.target.value)} rows={2}
                                    className="w-full px-3 py-2 border border-orange-400 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none" />
                                  <div className="flex justify-end gap-2 mt-1">
                                    <button onClick={() => setEditingId(null)} className="p-1 text-gray-500 hover:text-gray-700"><X className="w-4 h-4" /></button>
                                    <button onClick={() => handleEditSave(message.id)} className="p-1 text-green-600 hover:text-green-700"><Check className="w-4 h-4" /></button>
                                  </div>
                                </div>
                              ) : (
                                <div className={`px-4 py-2 rounded-lg ${isOwn ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white' : 'bg-gray-100 text-gray-900'}`}>
                                  <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                                  <p className={`text-xs mt-1 ${isOwn ? 'text-white/80' : 'text-gray-500'}`}>{formatTime(message.created_at)}</p>
                                </div>
                              )}
                              {isOwn && editingId !== message.id && (
                                <div className="flex gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => handleEditStart(message)} className="p-1 text-gray-400 hover:text-orange-500 transition-colors" title="Редактировать">
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button onClick={() => handleDelete(message.id)} className="p-1 text-gray-400 hover:text-red-500 transition-colors" title="Удалить">
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 flex-shrink-0">
                  <div className="flex items-end space-x-2">
                    <textarea value={messageText} onChange={e => setMessageText(e.target.value)}
                      placeholder="Напишите сообщение..." rows={1}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSendMessage(); } }} />
                    <button type="submit" disabled={!messageText.trim() || sendingMessage}
                      className="p-2 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-lg hover:from-red-600 hover:to-orange-600 transition-all disabled:opacity-50">
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Enter — отправить, Shift+Enter — новая строка</p>
                </form>
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 flex items-center justify-center h-full">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Выберите чат</h3>
                  <p className="text-gray-600">Начните общение с кандидатами</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
