import React, { useState, useEffect, useRef } from 'react';
import { Message } from '../types';
import { Sparkles, Loader2, RefreshCw, ArrowUp, Zap, Image, FileText, Upload } from 'lucide-react';
import { sendChatMessage, getUserCredits, checkBackendHealth } from '../services/apiService';
import { useAuth } from '../providers/AuthProvider';
import { saveMessage, recordTokenUsage, getConversationMessages } from '../services/firestoreService';

interface ChatWindowProps {
  onDeductCredit: () => void;
  onRefreshCredits: () => void;
  credits: number;
  onOpenTopUp: () => void;
  conversationId?: string;
  onConversationCreated?: (id: string) => void;
}

const QUICK_PROMPTS = [
  "How much is $1 in Kwacha?",
  "Write a CV for a teacher",
  "Business ideas in Lusaka",
  "Explain Quantum Physics",
];

// Simple formatter to handle bold text (**text**) and code blocks (```code```)
// avoiding heavy markdown libraries for this lightweight app.
const FormatText: React.FC<{ text: string }> = ({ text }) => {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`|\n)/g);
  
  return (
    <span>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={i} className="bg-slate-100 px-1 py-0.5 rounded text-pink-600 font-mono text-sm">{part.slice(1, -1)}</code>;
        }
        if (part === '\n') {
          return <br key={i} />;
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
};

const ChatWindow: React.FC<ChatWindowProps> = ({ 
  onDeductCredit, 
  onRefreshCredits,
  credits,
  onOpenTopUp,
  conversationId: initialConversationId,
  onConversationCreated
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(initialConversationId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Load conversation messages when conversationId changes
  useEffect(() => {
    if (conversationId && user) {
      const loadMessages = async () => {
        try {
          const firestoreMessages = await getConversationMessages(conversationId);
          const convertedMessages: Message[] = firestoreMessages.map(msg => ({
            role: msg.role === 'model' ? 'model' : 'user',
            text: msg.text,
            timestamp: msg.timestamp?.toMillis?.() || Date.now(),
          }));
          setMessages(convertedMessages);
        } catch (error) {
          console.error('Failed to load conversation messages:', error);
        }
      };
      loadMessages();
    } else if (!conversationId) {
      // Clear messages if no conversation
      setMessages([]);
    }
  }, [conversationId, user]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [inputText]);

  const handleSend = async (textOverride?: string, attachmentUrl?: string, type: 'text' | 'image' | 'file' = 'text') => {
    const textToSend = textOverride || inputText;
    console.log('[ChatWindow] handleSend called', { textToSend, isLoading, user: !!user, credits });
    
    if (!textToSend.trim()) {
      console.log('[ChatWindow] No text to send');
      return;
    }
    
    if (isLoading) {
      console.log('[ChatWindow] Already loading');
      return;
    }
    
    if (!user) {
      console.log('[ChatWindow] No user');
      return;
    }

    if (credits <= 0) {
        console.log('[ChatWindow] No credits, opening top up');
        onOpenTopUp();
        return;
    }
    
    console.log('[ChatWindow] Proceeding with send...');

    // Create conversation if it doesn't exist
    let currentConversationId = conversationId;
    if (!currentConversationId) {
      try {
        const { createConversation } = await import('../services/firestoreService');
        const title = textToSend.slice(0, 50) + (textToSend.length > 50 ? '...' : '');
        console.log('[ChatWindow] Creating conversation with title:', title);
        currentConversationId = await createConversation(user.uid, title);
        console.log('[ChatWindow] Conversation created with ID:', currentConversationId);
        setConversationId(currentConversationId);
        onConversationCreated?.(currentConversationId);
      } catch (err) {
        console.error('[ChatWindow] Failed to create conversation:', err);
        // Continue anyway - we can save messages later or create conversation on next message
      }
    }

    const userMessage: Message = { role: 'user', text: textToSend, timestamp: Date.now() };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    // Save user message to Firestore (don't block on this)
    if (currentConversationId) {
      saveMessage(currentConversationId, user.uid, 'user', textToSend, undefined, type, attachmentUrl)
        .catch(err => {
          console.error('[ChatWindow] Failed to save message to Firestore:', err);
          // Don't block sending if Firestore save fails
        });
    }

    // Optimistically deduct credit (will be confirmed by backend)
    onDeductCredit();

    try {
      // Check if backend is running
      const backendHealthy = await checkBackendHealth();
      if (!backendHealthy) {
        throw new Error('Backend server is not running. Please start it with: cd backend && npm run dev');
      }

      let fullResponseText = '';
      let isFirstChunk = true;
      let estimatedTokens = 0;

      // Stream response from backend API
      for await (const chunk of sendChatMessage(userMessage.text)) {
        fullResponseText += chunk;
        // Rough token estimation (4 chars ≈ 1 token)
        estimatedTokens = Math.ceil((textToSend.length + fullResponseText.length) / 4);

        if (isFirstChunk) {
          setMessages(prev => [
            ...prev,
            { role: 'model', text: fullResponseText, timestamp: Date.now() }
          ]);
          isFirstChunk = false;
        } else {
          setMessages(prev => {
            const newHistory = [...prev];
            const lastMsg = newHistory[newHistory.length - 1];
            if (lastMsg.role === 'model') {
              lastMsg.text = fullResponseText;
            }
            return newHistory;
          });
        }
        
        // Force scroll on new chunks
        if (messagesEndRef.current) {
          const container = messagesEndRef.current.parentElement;
          if (container) {
            container.scrollTop = container.scrollHeight;
          }
        }
      }

      // Save AI response to Firestore and record token usage (don't block on this)
      if (currentConversationId && fullResponseText) {
        Promise.all([
          saveMessage(currentConversationId, user.uid, 'model', fullResponseText, estimatedTokens, 'text'),
          recordTokenUsage(user.uid, type === 'image' ? 'image_upload' : type === 'file' ? 'file_upload' : 'chat', estimatedTokens, currentConversationId)
        ]).catch(err => {
          console.error('[ChatWindow] Failed to save response to Firestore:', err);
          // Don't block on Firestore errors
        });
      }

      // Refresh credits from backend after successful response
      onRefreshCredits();
    } catch (error: any) {
      console.error('[ChatWindow] Chat error:', error);
      
      // Handle specific error cases
      if (error.message?.includes('Backend server is not running')) {
        setMessages(prev => [
          ...prev,
          { 
            role: 'model', 
            text: '❌ Backend server is not running!\n\nPlease start the backend server:\n1. Open a terminal\n2. Run: cd backend && npm run dev\n3. Wait for "Backend Server running on port 3001"\n4. Try sending your message again', 
            timestamp: Date.now() 
          }
        ]);
        // Refund the credit since the request failed
        onRefreshCredits();
        return;
      }
      
      if (error.message === 'INSUFFICIENT_CREDITS') {
        setMessages(prev => [
          ...prev,
          { 
            role: 'model', 
            text: 'You have run out of credits. Please top up to continue chatting.', 
            timestamp: Date.now() 
          }
        ]);
        onOpenTopUp();
      } else if (error.message === 'RATE_LIMIT_EXCEEDED') {
        setMessages(prev => [
          ...prev,
          { 
            role: 'model', 
            text: 'You are sending messages too quickly. Please wait a moment and try again.', 
            timestamp: Date.now() 
          }
        ]);
      } else {
        // Show the actual error message if available
        const errorText = error.message?.includes('API key') || error.message?.includes('configuration')
          ? error.message
          : error.message || 'I apologize, but I encountered an error. Please check your connection and try again.';
        
        setMessages(prev => [
          ...prev,
          { 
            role: 'model', 
            text: errorText, 
            timestamp: Date.now() 
          }
        ]);
      }
      
      // Refresh credits to get accurate count
      onRefreshCredits();
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // For now, we'll just send the file name as text
    // In production, you'd upload to Firebase Storage and get URL
    const fileName = file.name;
    await handleSend(`[Image: ${fileName}]`, undefined, 'image');
    
    // Reset input
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // For now, we'll just send the file name as text
    // In production, you'd upload to Firebase Storage and get URL
    const fileName = file.name;
    await handleSend(`[File: ${fileName}]`, undefined, 'file');
    
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 pb-32">
        {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-100 mb-6">
                    <Sparkles size={32} className="text-emerald-500 fill-emerald-100" />
                </div>
                <h2 className="text-2xl font-bold text-slate-800 mb-2">Muli Shani!</h2>
                <p className="text-slate-400 text-center max-w-xs mb-8">
                    I'm your intelligent assistant. Ask me anything about Zambia or the world.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
                    {QUICK_PROMPTS.map((prompt, idx) => (
                        <button 
                            key={idx}
                            onClick={() => handleSend(prompt)}
                            disabled={isLoading}
                            className="text-sm text-slate-600 bg-white border border-slate-200 hover:border-emerald-400 hover:text-emerald-700 hover:shadow-md p-3 rounded-xl transition-all text-left"
                        >
                            {prompt}
                        </button>
                    ))}
                </div>
            </div>
        ) : (
            <>
                {messages.map((msg, index) => (
                <div
                    key={index}
                    className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                    <div className={`flex max-w-[90%] md:max-w-[75%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    
                    {/* Avatar */}
                    {msg.role === 'model' && (
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center flex-shrink-0 mt-1 shadow-md shadow-emerald-200">
                            <Zap size={14} className="text-white fill-white" />
                        </div>
                    )}

                    {/* Bubble */}
                    <div className={`p-4 rounded-2xl text-[15px] leading-relaxed shadow-sm break-words ${
                        msg.role === 'user' 
                        ? 'bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-tr-sm shadow-lg' 
                        : 'bg-white text-slate-700 border border-slate-200 rounded-tl-sm shadow-md'
                    }`}>
                        <FormatText text={msg.text} />
                    </div>
                    </div>
                </div>
                ))}
                {isLoading && messages[messages.length - 1]?.role === 'user' && (
                    <div className="flex w-full justify-start animate-in fade-in duration-300">
                        <div className="flex gap-3">
                            <div className="w-8 h-8 rounded-full bg-white border border-slate-100 flex items-center justify-center shadow-sm">
                                <Loader2 size={14} className="text-emerald-500 animate-spin" />
                            </div>
                            <div className="bg-slate-100 px-4 py-3 rounded-2xl rounded-tl-sm">
                                <div className="flex gap-1">
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                    <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Floating Glassmorphism */}
      <div className="absolute bottom-0 left-0 w-full p-4 bg-gradient-to-t from-slate-50 via-slate-50/95 to-transparent pt-8 pb-safe">
        <div className="max-w-4xl mx-auto">
            {credits <= 0 ? (
                <div className="space-y-2">
                    <button 
                        onClick={onOpenTopUp}
                        className="w-full bg-slate-900 text-white rounded-2xl p-4 flex items-center justify-center gap-3 font-bold hover:scale-[1.01] active:scale-[0.99] transition-all shadow-xl shadow-slate-200"
                    >
                        <RefreshCw size={20} className="animate-spin-slow" />
                        <span>Run out of fuel? Top up now</span>
                    </button>
                    <button
                        onClick={onRefreshCredits}
                        className="w-full text-sm text-slate-500 hover:text-emerald-600 transition-colors"
                    >
                        Refresh credits
                    </button>
                </div>
            ) : (
                <div className="relative flex items-end gap-2 bg-white p-2 rounded-[24px] shadow-xl shadow-slate-200/50 border border-slate-200 focus-within:border-emerald-400 focus-within:ring-4 focus-within:ring-emerald-500/10 transition-all">
                    {/* Upload Buttons */}
                    <div className="flex items-center gap-1 pl-2 pb-2">
                        <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                            disabled={isLoading}
                        />
                        <button
                            onClick={() => imageInputRef.current?.click()}
                            disabled={isLoading}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all disabled:opacity-50"
                            title="Upload image"
                        >
                            <Image size={18} />
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".txt,.pdf,.doc,.docx"
                            onChange={handleFileUpload}
                            className="hidden"
                            disabled={isLoading}
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isLoading}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all disabled:opacity-50"
                            title="Upload file"
                        >
                            <FileText size={18} />
                        </button>
                    </div>
                    <div className="pl-1 pb-3 text-slate-400">
                        <Sparkles size={20} />
                    </div>
                    <textarea
                        ref={textareaRef}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={handleKeyPress}
                        placeholder="Message AI..."
                        className="flex-1 bg-transparent text-slate-900 px-2 py-3 focus:outline-none resize-none max-h-32 scrollbar-hide text-base"
                        rows={1}
                    />
                    <button
                        onClick={() => handleSend()}
                        disabled={!inputText.trim() || isLoading}
                        className={`p-3 rounded-full flex-shrink-0 transition-all mb-0.5 ${
                        !inputText.trim() || isLoading
                            ? 'bg-slate-100 text-slate-400'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md transform hover:scale-105 active:scale-95'
                        }`}
                    >
                        {isLoading ? <Loader2 size={20} className="animate-spin" /> : <ArrowUp size={24} strokeWidth={2.5} />}
                    </button>
                </div>
            )}
            <div className="text-center mt-2.5">
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                    1 Token / Message
                </span>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;