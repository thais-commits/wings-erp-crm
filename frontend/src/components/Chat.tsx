import React, { useEffect, useState, useRef, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import {
  Search,
  Send,
  Plus,
  User,
  Phone,
  MessageSquare,
  Clock,
  Wifi,
  X,
  Bot
} from 'lucide-react';

export interface WhatsAppMessage {
  id?: string;
  phone: string;
  name?: string;
  message: string;
  sender: string;
  created_at?: string;
}

export interface Conversation {
  phone: string;
  name: string;
  lastMessage: WhatsAppMessage;
}

export default function Chat() {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [newMessageText, setNewMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [realtimeStatus, setRealtimeStatus] = useState<'connected' | 'connecting' | 'error'>('connecting');

  // Custom contact names for newly started chats without existing messages
  const [customContactNames, setCustomContactNames] = useState<Record<string, string>>({});

  // Modal for new conversation
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newChatPhone, setNewChatPhone] = useState('');
  const [newChatName, setNewChatName] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedPhone]);

  // Fetch initial messages and subscribe to Realtime updates
  useEffect(() => {
    let isMounted = true;

    const fetchMessages = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('whatsapp_messages')
          .select('*')
          .order('created_at', { ascending: true });

        if (error) {
          console.error('Erro ao buscar mensagens:', error);
        } else if (data && isMounted) {
          const msgs = data as WhatsAppMessage[];
          setMessages(msgs);
          if (msgs.length > 0) {
            setSelectedPhone((prev) => prev || msgs[msgs.length - 1].phone);
          }
        }
      } catch (err) {
        console.error('Erro de conexão com Supabase:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchMessages();

    // Set up Realtime subscription
    const channel = supabase
      .channel('public:whatsapp_messages')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'whatsapp_messages',
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newMsg = payload.new as WhatsAppMessage;
            setMessages((prev) => {
              if (prev.some((m) => m.id && m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
          } else if (payload.eventType === 'UPDATE') {
            const updatedMsg = payload.new as WhatsAppMessage;
            setMessages((prev) =>
              prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m))
            );
          } else if (payload.eventType === 'DELETE') {
            const oldMsg = payload.old as WhatsAppMessage;
            setMessages((prev) => prev.filter((m) => m.id !== oldMsg.id));
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
          setRealtimeStatus('error');
        }
      });

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  // Process messages into unique conversations
  const conversations: Conversation[] = useMemo(() => {
    const map = new Map<string, { phone: string; name: string; lastMessage: WhatsAppMessage }>();

    messages.forEach((msg) => {
      const phone = msg.phone;
      if (!phone) return;

      const existing = map.get(phone);
      const name = msg.name && msg.name.trim() !== '' ? msg.name : (existing?.name || customContactNames[phone] || phone);

      if (!existing) {
        map.set(phone, { phone, name, lastMessage: msg });
      } else {
        const currentDate = msg.created_at ? new Date(msg.created_at).getTime() : 0;
        const existingDate = existing.lastMessage.created_at ? new Date(existing.lastMessage.created_at).getTime() : 0;

        if (currentDate >= existingDate) {
          map.set(phone, { phone, name, lastMessage: msg });
        } else if (!existing.name && msg.name) {
          map.set(phone, { ...existing, name: msg.name });
        }
      }
    });

    const list = Array.from(map.values());
    list.sort((a, b) => {
      const timeA = a.lastMessage.created_at ? new Date(a.lastMessage.created_at).getTime() : 0;
      const timeB = b.lastMessage.created_at ? new Date(b.lastMessage.created_at).getTime() : 0;
      return timeB - timeA;
    });

    return list;
  }, [messages, customContactNames]);

  // Filter conversations by search term
  const filteredConversations = conversations.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get active messages for selected phone
  const activeMessages = selectedPhone
    ? messages.filter((m) => m.phone === selectedPhone)
    : [];

  const activeContact = conversations.find((c) => c.phone === selectedPhone);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessageText.trim() || !selectedPhone) return;

    const contactName = activeContact?.name || customContactNames[selectedPhone] || selectedPhone;
    const textToSend = newMessageText.trim();
    setNewMessageText('');

    try {
      const { data, error } = await supabase
        .from('whatsapp_messages')
        .insert([
          {
            phone: selectedPhone,
            name: contactName,
            message: textToSend,
            sender: 'agent',
          },
        ])
        .select();

      if (error) {
        console.error('Erro ao enviar mensagem:', error);
        alert('Erro ao enviar mensagem: ' + error.message);
      } else if (data && data.length > 0) {
        const insertedMsg = data[0] as WhatsAppMessage;
        setMessages((prev) => {
          if (prev.some((m) => m.id === insertedMsg.id)) return prev;
          return [...prev, insertedMsg];
        });
      }
    } catch (err) {
      console.error('Erro ao conectar ao Supabase:', err);
    }
  };

  const handleStartNewChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatPhone.trim()) return;

    const formattedPhone = newChatPhone.trim();
    const formattedName = newChatName.trim() || formattedPhone;

    setCustomContactNames((prev) => ({
      ...prev,
      [formattedPhone]: formattedName,
    }));

    setSelectedPhone(formattedPhone);
    setIsModalOpen(false);
    setNewChatPhone('');
    setNewChatName('');
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] bg-[#0f0f0f] border border-gray-800 rounded-2xl overflow-hidden">
      {/* Sidebar - Conversation List */}
      <div className="w-80 md:w-96 bg-[#1a1a1a] border-r border-gray-800 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#141414]">
          <div className="flex items-center gap-2">
            <MessageSquare className="text-[#ff4d00]" size={22} />
            <h2 className="font-bold text-lg text-white">Conversas</h2>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-[#ff4d00] hover:bg-[#e64500] text-white p-2 rounded-xl flex items-center gap-1 font-semibold text-xs transition-all"
            title="Nova Conversa"
          >
            <Plus size={18} />
            <span>Nova</span>
          </button>
        </div>

        {/* Realtime Status Indicator */}
        <div className="px-4 py-2 border-b border-gray-800/60 bg-[#111111] flex items-center justify-between text-xs">
          <span className="text-gray-400">Status Supabase Realtime:</span>
          <span className="flex items-center gap-1.5 font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                realtimeStatus === 'connected'
                  ? 'bg-green-500 animate-pulse'
                  : realtimeStatus === 'connecting'
                  ? 'bg-yellow-500 animate-ping'
                  : 'bg-red-500'
              }`}
            ></span>
            <span
              className={
                realtimeStatus === 'connected'
                  ? 'text-green-400'
                  : realtimeStatus === 'connecting'
                  ? 'text-yellow-400'
                  : 'text-red-400'
              }
            >
              {realtimeStatus === 'connected'
                ? 'Conectado'
                : realtimeStatus === 'connecting'
                ? 'Conectando...'
                : 'Erro'}
            </span>
          </span>
        </div>

        {/* Search Bar */}
        <div className="p-3 border-b border-gray-800 bg-[#161616]">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Buscar contato ou número..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0f0f0f] border border-gray-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff4d00] transition-colors"
            />
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-800/50">
          {loading ? (
            <div className="p-8 text-center text-gray-500 text-sm flex flex-col items-center gap-2">
              <div className="w-6 h-6 border-2 border-[#ff4d00] border-t-transparent rounded-full animate-spin"></div>
              <span>Carregando conversas...</span>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              {searchTerm ? 'Nenhuma conversa encontrada.' : 'Nenhuma conversa registrada.'}
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = selectedPhone === conv.phone;
              return (
                <button
                  key={conv.phone}
                  onClick={() => setSelectedPhone(conv.phone)}
                  className={`w-full p-4 flex items-center gap-3 text-left transition-all ${
                    isSelected
                      ? 'bg-[#ff4d00]/15 border-l-4 border-[#ff4d00]'
                      : 'hover:bg-white/5 border-l-4 border-transparent'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-[#262626] border border-gray-700 flex items-center justify-center font-bold text-white shrink-0">
                    {conv.name ? conv.name.charAt(0).toUpperCase() : <User size={20} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <h3 className="font-semibold text-sm text-white truncate">
                        {conv.name}
                      </h3>
                      <span className="text-[10px] text-gray-500 shrink-0 ml-1">
                        {formatTime(conv.lastMessage.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 truncate">
                      {conv.lastMessage.sender === 'agent' || conv.lastMessage.sender === 'me'
                        ? `Você: ${conv.lastMessage.message}`
                        : conv.lastMessage.message}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-[#0f0f0f]">
        {selectedPhone ? (
          <>
            {/* Header */}
            <div className="p-4 border-b border-gray-800 bg-[#141414] flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#ff4d00]/20 border border-[#ff4d00]/40 flex items-center justify-center font-bold text-[#ff4d00]">
                  {(activeContact?.name || customContactNames[selectedPhone]) ? (
                    (activeContact?.name || customContactNames[selectedPhone]).charAt(0).toUpperCase()
                  ) : (
                    <User size={18} />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    {activeContact?.name || customContactNames[selectedPhone] || selectedPhone}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Phone size={12} className="text-[#ff4d00]" />
                    <span>{selectedPhone}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="bg-green-500/10 text-green-400 border border-green-500/20 text-xs px-3 py-1 rounded-full flex items-center gap-1.5 font-medium">
                  <Wifi size={12} /> Realtime Ativo
                </span>
              </div>
            </div>

            {/* Messages Container */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-[#0a0a0a]">
              {activeMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500 text-sm gap-2">
                  <MessageSquare size={32} className="text-gray-600" />
                  <p>Inicie a conversa enviando uma mensagem abaixo.</p>
                </div>
              ) : (
                activeMessages.map((msg, idx) => {
                  const isOutgoing = msg.sender === 'agent' || msg.sender === 'me';
                  return (
                    <div
                      key={msg.id || idx}
                      className={`flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[75%] md:max-w-[60%] rounded-2xl px-4 py-3 text-sm shadow-md break-words ${
                          isOutgoing
                            ? 'bg-[#ff4d00] text-white rounded-br-none'
                            : 'bg-[#1f1f1f] text-gray-100 border border-gray-800 rounded-bl-none'
                        }`}
                      >
                        {!isOutgoing && (
                          <div className="text-[11px] font-bold text-[#ff4d00] mb-1 flex items-center gap-1">
                            <span>{msg.name || msg.phone}</span>
                          </div>
                        )}
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                        <div
                          className={`text-[10px] mt-1.5 flex items-center gap-1 justify-end ${
                            isOutgoing ? 'text-white/80' : 'text-gray-500'
                          }`}
                        >
                          <Clock size={10} />
                          <span>{formatTime(msg.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input Form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-800 bg-[#141414] flex gap-3">
              <input
                type="text"
                placeholder="Digite sua mensagem..."
                value={newMessageText}
                onChange={(e) => setNewMessageText(e.target.value)}
                className="flex-1 bg-[#1f1f1f] border border-gray-800 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#ff4d00] transition-colors"
              />
              <button
                type="submit"
                disabled={!newMessageText.trim()}
                className="bg-[#ff4d00] hover:bg-[#e64500] disabled:opacity-50 disabled:hover:bg-[#ff4d00] text-white px-5 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shrink-0"
              >
                <span>Enviar</span>
                <Send size={16} />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 gap-4 p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#1a1a1a] border border-gray-800 flex items-center justify-center text-[#ff4d00]">
              <Bot size={32} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-1">WhatsApp IA & Supabase</h3>
              <p className="text-sm max-w-sm text-gray-400">
                Selecione uma conversa ao lado ou inicie um novo contato para enviar e receber mensagens em tempo real.
              </p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-2 bg-[#ff4d00] hover:bg-[#e64500] text-white px-6 py-2.5 rounded-xl font-semibold flex items-center gap-2 transition-all text-sm"
            >
              <Plus size={18} />
              <span>Iniciar Nova Conversa</span>
            </button>
          </div>
        )}
      </div>

      {/* New Conversation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>

            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Plus className="text-[#ff4d00]" size={22} />
              <span>Nova Conversa</span>
            </h3>

            <form onSubmit={handleStartNewChat} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">
                  Número de WhatsApp (com DDD)
                </label>
                <input
                  type="text"
                  placeholder="Ex: 5511999999999"
                  value={newChatPhone}
                  onChange={(e) => setNewChatPhone(e.target.value)}
                  required
                  className="w-full bg-[#0f0f0f] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff4d00]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">
                  Nome do Contato (Opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Maria Silva"
                  value={newChatName}
                  onChange={(e) => setNewChatName(e.target.value)}
                  className="w-full bg-[#0f0f0f] border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#ff4d00]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[#ff4d00] hover:bg-[#e64500] text-white px-5 py-2 text-sm rounded-xl font-bold transition-all"
                >
                  Iniciar Chat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
