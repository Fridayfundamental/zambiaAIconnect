import React, { useState, useEffect } from 'react';
import { AppView } from './types';
import ChatWindow from './components/ChatWindow';
import TopUpModal from './components/TopUpModal';
import AuthPanel from './components/AuthPanel';
import AnalyticsPanel from './components/AnalyticsPanel';
import ChatHistory from './components/ChatHistory';
import { useAuth } from './providers/AuthProvider';
import { getUserCredits as getBackendCredits, addCredits as addCreditsToBackend } from './services/apiService';
import { getUserCredits, addCredits, subscribeToUserData, getConversationMessages, ChatMessage as FirestoreMessage } from './services/firestoreService';
import { forceSetCreditsTo100 } from './services/creditHelper';
import { Coins, Zap, MessageSquare, Menu, Plus, ChevronRight, Sparkles, LogOut, BarChart3, History } from 'lucide-react';

// Constants
const STORAGE_KEY = 'zac_credits';
const DEFAULT_CREDITS = 0;
const MAX_CREDITS_FOR_PROGRESS = 100;
const CREDIT_THRESHOLD = 5;

const App: React.FC = () => {
  const { user, loading, signOutUser } = useAuth();
  const [view, setView] = useState<AppView>(AppView.HOME);
  const [currentConversationId, setCurrentConversationId] = useState<string | undefined>();
  const [showHistory, setShowHistory] = useState(false);
  const [credits, setCredits] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_CREDITS;
  });

  // Sync credits with Firestore when user changes
  useEffect(() => {
    if (!user) {
      setCredits(DEFAULT_CREDITS);
      localStorage.setItem(STORAGE_KEY, DEFAULT_CREDITS.toString());
      setView(AppView.HOME);
      return;
    }

    // Force initialize/refresh credits on mount
    const initializeCredits = async () => {
      try {
        console.log('[App] Initializing credits for user:', user.uid);
        // This will ensure user gets 100 free tokens
        const firestoreCredits = await getUserCredits(user.uid);
        console.log('[App] Got credits from Firestore:', firestoreCredits);
        setCredits(firestoreCredits);
        localStorage.setItem(STORAGE_KEY, firestoreCredits.toString());
      } catch (err) {
        console.error('[App] Failed to initialize credits:', err);
        // Set to 100 as fallback
        setCredits(100);
        localStorage.setItem(STORAGE_KEY, '100');
      }
    };
    
    initializeCredits();

    // Subscribe to real-time credit updates from Firestore
    const unsubscribe = subscribeToUserData(user.uid, async (userData) => {
      if (userData) {
        // Ensure user has at least 100 credits if they haven't used any tokens
        let finalCredits = userData.credits;
        const hasNoTokenUsage = !userData.tokensUsed || userData.tokensUsed === 0;
        if (finalCredits <= 0 && hasNoTokenUsage) {
          // Give them 100 free tokens
          try {
            finalCredits = await getUserCredits(user.uid); // This will update to 100
          } catch (err) {
            console.error('Failed to update credits:', err);
          }
        }
        setCredits(finalCredits);
        localStorage.setItem(STORAGE_KEY, finalCredits.toString());
      } else {
        // User doesn't exist yet, initialize with 100 free credits
        getUserCredits(user.uid)
          .then(firestoreCredits => {
            setCredits(firestoreCredits);
            localStorage.setItem(STORAGE_KEY, firestoreCredits.toString());
          })
          .catch(err => {
            console.error('Failed to initialize user credits:', err);
            // Fallback to backend
            getBackendCredits()
              .then(backendCredits => {
                setCredits(backendCredits);
                localStorage.setItem(STORAGE_KEY, backendCredits.toString());
              })
              .catch(err => {
                console.error('Failed to sync credits:', err);
              });
          });
      }
    });

    return () => unsubscribe();
  }, [user]);

  // Sync credits to localStorage when they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, credits.toString());
  }, [credits]);

  const addCreditsHandler = async (amount: number) => {
    if (!user) return;
    try {
      // Add credits to Firestore (primary)
      const newCredits = await addCredits(user.uid, amount);
      setCredits(newCredits);
      
      // Also sync with backend if needed
      try {
        await addCreditsToBackend(amount);
      } catch (backendError) {
        console.warn('Backend credit sync failed, Firestore is source of truth:', backendError);
      }
      
      setView(AppView.CHAT);
    } catch (error) {
      console.error('Failed to add credits:', error);
      // Fallback to backend only
      try {
        const newCredits = await addCreditsToBackend(amount);
        setCredits(newCredits);
        setView(AppView.CHAT);
      } catch (backendError) {
        console.error('Both Firestore and backend failed:', backendError);
      }
    }
  };

  // Credits are now deducted on the backend, but we update locally for immediate UI feedback
  const deductCredit = () => {
    setCredits(prev => Math.max(0, prev - 1));
  };

  // Refresh credits from Firestore
  const refreshCredits = async () => {
    if (!user) return;
    try {
      const firestoreCredits = await getUserCredits(user.uid);
      setCredits(firestoreCredits);
    } catch (error) {
      console.error('Failed to refresh credits from Firestore:', error);
      // Fallback to backend
      try {
        const backendCredits = await getBackendCredits();
        setCredits(backendCredits);
      } catch (backendError) {
        console.error('Failed to refresh credits from backend:', backendError);
      }
    }
  };

  // Force fix credits (emergency function)
  const forceFixCredits = async () => {
    if (!user) return;
    try {
      await forceSetCreditsTo100(user.uid);
      await refreshCredits();
      alert('Credits fixed! You should now have 100 tokens.');
    } catch (error) {
      console.error('Failed to force fix credits:', error);
      alert('Failed to fix credits. Check console for errors.');
    }
  };

  const handleTopUpClose = () => {
    setView(credits > 0 ? AppView.CHAT : AppView.HOME);
  };

  const renderHome = () => (
    <div className="flex flex-col h-full overflow-y-auto bg-grid-pattern">
      <div className="flex-1 flex flex-col items-center pt-12 px-6 pb-6 text-center max-w-md mx-auto w-full">
        <div className="relative mb-8 group">
          <div className="absolute inset-0 bg-emerald-400 blur-xl opacity-30 rounded-full animate-pulse"></div>
          <div className="relative w-24 h-24 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-3xl flex items-center justify-center shadow-xl shadow-emerald-200 rotate-3 transition-transform group-hover:rotate-0 duration-300">
            <Zap size={48} className="text-white drop-shadow-md" />
          </div>
          <div className="absolute -top-2 -right-2 bg-white p-2 rounded-full shadow-lg animate-float">
             <Sparkles size={20} className="text-amber-400 fill-amber-400" />
          </div>
        </div>

        <h1 className="text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">kwacha</span>AI
        </h1>
        <p className="text-slate-500 text-lg mb-10 font-medium leading-relaxed">
          World-class AI intelligence, tailored for Zambia. 100 free tokens on signup!
        </p>

        {!user && (
          <div className="w-full mb-10">
            <AuthPanel onSuccess={() => setView(AppView.CHAT)} />
          </div>
        )}

        {/* Balance Card */}
        {user && (
          <div className="w-full bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 p-1 mb-8 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-3 opacity-5">
                <Coins size={100} />
            </div>
            <div className="p-6 pb-3">
                <div className="flex justify-between items-end mb-3">
                  <span className="text-slate-400 font-semibold text-sm uppercase tracking-wider">
                    Available Balance
                  </span>
                  <span className={`text-4xl font-extrabold ${credits > 0 ? 'text-slate-900' : 'text-red-500'}`}>
                      {credits}
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 mb-3 overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${
                        credits > CREDIT_THRESHOLD
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : 'bg-gradient-to-r from-red-400 to-red-500'
                      }`}
                      style={{
                        width: `${Math.min(100, (credits / MAX_CREDITS_FOR_PROGRESS) * 100)}%`,
                      }}
                    />
                </div>
                <p className="text-xs text-slate-400 text-left font-medium">
                    {credits === 0 ? 'You\'ve used all your free tokens. Top up to continue!' : `${credits} free tokens remaining`}
                </p>
            </div>
            <div className="grid grid-cols-2 gap-1 mt-2 px-1 pb-1">
              <button
                onClick={() => setView(AppView.CHAT)}
                className="py-4 rounded-2xl m-1 font-bold transition-all flex items-center justify-center gap-2 active:scale-95 bg-slate-900 text-white hover:bg-slate-800 shadow-md"
              >
                <MessageSquare size={18} />
                Chat
              </button>
              <button
                onClick={() => setView(AppView.TOPUP)}
                className="py-4 rounded-2xl m-1 font-bold transition-all flex items-center justify-center gap-2 active:scale-95 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 shadow-sm"
              >
                <Plus size={18} />
                Top Up
              </button>
            </div>
          </div>
        )}

        {/* Features / Quick Links */}
        <div className="w-full grid gap-4">
             <button 
                onClick={() => setView(AppView.TOPUP)}
                className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:border-emerald-200 transition-all group text-left"
             >
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                        <Coins size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-900">Buy Bundles</h3>
                        <p className="text-xs text-slate-500">Mobile Money (Airtel/MTN/Zamtel)</p>
                    </div>
                </div>
            <ChevronRight
              size={20}
              className="text-slate-300 group-hover:text-emerald-500 transition-colors"
            />
             </button>
             
             <div className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-2xl shadow-sm opacity-70 grayscale cursor-not-allowed">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                        <Sparkles size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-slate-900">Premium Pro</h3>
                        <p className="text-xs text-slate-500">Unlimited access (Coming Soon)</p>
                    </div>
                </div>
             </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex flex-col bg-slate-50 font-sans">
      {/* Navigation Bar */}
        <header className="flex-none h-16 flex items-center justify-between px-4 sm:px-6 z-30 fixed top-0 w-full glass-panel border-b border-slate-200/50 shadow-sm">
        <div
          className="flex items-center gap-2.5 cursor-pointer group"
          onClick={() => setView(AppView.HOME)}
        >
                <div className="w-9 h-9 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200/50 transition-transform group-hover:scale-105">
                    <Zap size={18} className="text-white fill-white" />
                </div>
          <span className="font-extrabold text-slate-800 text-lg hidden sm:block tracking-tight">
            kwachaAI
          </span>
            </div>
            
        <div className="flex items-center gap-2">
          {user && view === AppView.CHAT && (
            <>
              <button
                onClick={() => setShowHistory(!showHistory)}
                className={`p-2.5 rounded-xl transition-colors ${
                  showHistory
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
                title="Chat History"
              >
                <History size={20} />
              </button>
              <button
                onClick={() => {
                  setView(AppView.ANALYTICS);
                  setShowHistory(false);
                }}
                className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors"
                title="Analytics"
              >
                <BarChart3 size={20} />
              </button>
            </>
          )}

          <button
            onClick={() => user && setView(AppView.TOPUP)}
            disabled={!user}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all shadow-sm active:scale-95 group ${
              user
                ? 'bg-white/80 border border-slate-200 hover:border-emerald-300'
                : 'bg-slate-100 border border-slate-200 cursor-not-allowed text-slate-400'
            }`}
          >
            <div className="w-5 h-5 bg-amber-100 rounded-full flex items-center justify-center text-amber-600">
              <Coins size={12} className="fill-current" />
            </div>
            <span className="font-bold text-slate-700 text-sm">{credits}</span>
            {user && <Plus size={14} className="text-slate-400 group-hover:text-emerald-500" />}
          </button>

          {user && credits === 0 && (
            <button
              onClick={forceFixCredits}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition text-xs font-semibold"
              title="Fix credits"
            >
              Fix Credits
            </button>
          )}
          {user && (
            <button
              onClick={signOutUser}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
            >
              <LogOut size={16} />
              <span className="text-sm font-semibold hidden sm:inline">Sign out</span>
            </button>
          )}

          {view !== AppView.HOME && (
            <button
              onClick={() => {
                setView(AppView.HOME);
                setShowHistory(false);
              }}
              className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors active:bg-slate-200"
            >
              <Menu size={20} />
            </button>
          )}
        </div>
        </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative pt-16 h-full">
        {loading && (
          <div className="flex h-full items-center justify-center text-slate-500">
            Loading your account...
          </div>
        )}

        {!loading && (
          <>
            {view === AppView.HOME && renderHome()}

            {view === AppView.CHAT && user && (
              <div className="flex h-full">
                {showHistory && (
                  <div className="w-80 border-r border-slate-200 hidden md:block">
                    <ChatHistory
                      userId={user.uid}
                      selectedConversationId={currentConversationId || null}
                      onSelectConversation={(id) => {
                        setCurrentConversationId(id);
                        setView(AppView.CHAT);
                      }}
                      onNewConversation={() => {
                        setCurrentConversationId(undefined);
                        setView(AppView.CHAT);
                      }}
                      onClose={() => setShowHistory(false)}
                      refreshTrigger={historyRefreshTrigger}
                    />
                  </div>
                )}
                <div className="flex-1">
                  <ChatWindow
                    credits={credits}
                    onDeductCredit={deductCredit}
                    onRefreshCredits={refreshCredits}
                    onOpenTopUp={() => setView(AppView.TOPUP)}
                    conversationId={currentConversationId}
                    onConversationCreated={(id) => {
                      console.log('[App] Conversation created:', id);
                      setCurrentConversationId(id);
                      setShowHistory(true);
                      // Force refresh of history after a short delay
                      setTimeout(() => {
                        setHistoryRefreshTrigger(prev => prev + 1);
                      }, 1000);
                    }}
                  />
                </div>
              </div>
            )}

            {view === AppView.ANALYTICS && user && (
              <AnalyticsPanel userId={user.uid} onClose={() => setView(AppView.CHAT)} />
            )}
          </>
        )}
      </main>

        {/* Modal Layer */}
      {view === AppView.TOPUP && user && (
        <TopUpModal onClose={handleTopUpClose} onSuccess={addCreditsHandler} />
        )}
    </div>
  );
};

export default App;