import React, { useState, useEffect } from 'react';
import { ChatConversation, getUserConversations, createConversation } from '../services/firestoreService';
import { MessageSquare, Plus, Trash2, X, RefreshCw } from 'lucide-react';

interface ChatHistoryProps {
  userId: string;
  selectedConversationId: string | null;
  onSelectConversation: (conversationId: string) => void;
  onNewConversation: () => void;
  onClose?: () => void;
  refreshTrigger?: number; // Add refresh trigger prop
}

const ChatHistory: React.FC<ChatHistoryProps> = ({
  userId,
  selectedConversationId,
  onSelectConversation,
  onNewConversation,
  onClose,
  refreshTrigger,
}) => {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversations();
  }, [userId]);

  // Refresh conversations when selected conversation changes or refresh trigger changes
  useEffect(() => {
    if (selectedConversationId || refreshTrigger) {
      // Small delay to ensure Firestore has updated
      const timer = setTimeout(() => {
        loadConversations();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [selectedConversationId, refreshTrigger]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      console.log('[ChatHistory] Loading conversations for user:', userId);
      const convos = await getUserConversations(userId);
      console.log('[ChatHistory] Loaded conversations:', convos.length, convos);
      setConversations(convos);
    } catch (error) {
      console.error('[ChatHistory] Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = async () => {
    try {
      const newId = await createConversation(userId, 'New Chat');
      onSelectConversation(newId);
      await loadConversations();
      onNewConversation();
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Chat History</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={loadConversations}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw size={18} className="text-slate-600" />
          </button>
          <button
            onClick={handleNewChat}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            title="New Chat"
          >
            <Plus size={20} className="text-slate-600" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              title="Close"
            >
              <X size={20} className="text-slate-600" />
            </button>
          )}
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="text-slate-400 text-sm">Loading...</div>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-center px-4">
            <MessageSquare size={32} className="text-slate-300 mb-2" />
            <p className="text-slate-400 text-sm">No conversations yet</p>
            <button
              onClick={handleNewChat}
              className="mt-3 text-emerald-600 text-sm font-semibold hover:text-emerald-700"
            >
              Start a new chat
            </button>
          </div>
        ) : (
          <div className="space-y-1">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => conv.id && onSelectConversation(conv.id)}
                className={`w-full text-left p-3 rounded-lg transition-all ${
                  selectedConversationId === conv.id
                    ? 'bg-emerald-50 border border-emerald-200'
                    : 'hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="flex items-start gap-2">
                  <MessageSquare
                    size={16}
                    className={`mt-0.5 flex-shrink-0 ${
                      selectedConversationId === conv.id ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${
                      selectedConversationId === conv.id ? 'text-emerald-900' : 'text-slate-900'
                    }`}>
                      {conv.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {conv.messageCount} message{conv.messageCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatHistory;
