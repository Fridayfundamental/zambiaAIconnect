import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot,
  serverTimestamp,
  increment,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  Timestamp
} from 'firebase/firestore';
import { db } from '../firebase';

export interface UserData {
  userId: string;
  credits: number;
  tokensUsed: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface ChatConversation {
  id?: string;
  userId: string;
  title: string;
  createdAt: any;
  updatedAt: any;
  messageCount: number;
}

export interface ChatMessage {
  id?: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'model';
  text: string;
  timestamp: any;
  tokensUsed?: number;
  type?: 'text' | 'image' | 'file';
  attachmentUrl?: string;
}

export interface TokenUsage {
  userId: string;
  operationType: 'chat' | 'image_upload' | 'file_upload' | 'text_analysis';
  tokensUsed: number;
  timestamp: any;
  conversationId?: string;
}

/**
 * Get or create user data in Firestore
 */
export async function getUserData(userId: string): Promise<UserData> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const userData = userSnap.data() as UserData;
    // If user exists but has less than 100 credits, give them 100 free tokens
    // This ensures everyone gets their free tokens
    const hasNoTokenUsage = !userData.tokensUsed || userData.tokensUsed === 0;
    if (userData.credits < 100 && (hasNoTokenUsage || userData.credits <= 0)) {
      await updateDoc(userRef, {
        credits: 100,
        updatedAt: serverTimestamp(),
      });
      return { ...userData, credits: 100, updatedAt: serverTimestamp() } as UserData;
    }
    return userData;
  } else {
    // Create new user with 100 free tokens
    const newUserData: UserData = {
      userId,
      credits: 100, // 100 free tokens for new users
      tokensUsed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newUserData);
    return newUserData;
  }
}

/**
 * Get user credits from Firestore
 * Also ensures user has at least 100 free tokens if they're a new user
 */
export async function getUserCredits(userId: string): Promise<number> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);
  
  if (!userSnap.exists()) {
    // Create new user with 100 free tokens
    const newUserData: UserData = {
      userId,
      credits: 100,
      tokensUsed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newUserData);
    console.log('[Firestore] Created new user with 100 credits');
    return 100;
  }
  
  const userData = userSnap.data() as UserData;
  console.log('[Firestore] Current user data:', { credits: userData.credits, tokensUsed: userData.tokensUsed });
  
  // SIMPLIFIED: If credits are less than 100, give them 100 free tokens
  // This is a promotion - everyone gets 100 free tokens
  if (userData.credits < 100) {
    console.log('[Firestore] User has less than 100 credits, setting to 100');
    try {
      await updateDoc(userRef, {
        credits: 100,
        updatedAt: serverTimestamp(),
      });
      console.log('[Firestore] Successfully updated credits to 100');
      return 100;
    } catch (error) {
      console.error('[Firestore] Error updating credits:', error);
      // If update fails, try to set the entire document
      try {
        await setDoc(userRef, {
          ...userData,
          credits: 100,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        console.log('[Firestore] Used setDoc merge to set credits to 100');
        return 100;
      } catch (setError) {
        console.error('[Firestore] Error with setDoc:', setError);
        return userData.credits; // Return current credits if all else fails
      }
    }
  }
  
  return userData.credits;
}

/**
 * Add credits to user account
 */
export async function addCredits(userId: string, amount: number): Promise<number> {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    credits: increment(amount),
    updatedAt: serverTimestamp(),
  });
  const updated = await getUserData(userId);
  return updated.credits;
}

/**
 * Deduct credits from user account
 */
export async function deductCredits(userId: string, amount: number = 1): Promise<boolean> {
  const userRef = doc(db, 'users', userId);
  const userData = await getUserData(userId);

  // Ensure user has their free 100 tokens if they haven't used any
  let currentCredits = userData.credits;
  const hasNoTokenUsage = !userData.tokensUsed || userData.tokensUsed === 0;
  if (currentCredits <= 0 && hasNoTokenUsage) {
    // Give them 100 free tokens first
    currentCredits = 100;
    await updateDoc(userRef, {
      credits: 100,
      updatedAt: serverTimestamp(),
    });
  }

  if (currentCredits < amount) {
    return false; // Insufficient credits
  }

  await updateDoc(userRef, {
    credits: increment(-amount),
    updatedAt: serverTimestamp(),
  });
  return true;
}

/**
 * Subscribe to user data changes in real-time
 */
export function subscribeToUserData(
  userId: string,
  callback: (data: UserData | null) => void
): () => void {
  const userRef = doc(db, 'users', userId);
  return onSnapshot(userRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data() as UserData);
    } else {
      callback(null);
    }
  }, (error) => {
    console.error('Error subscribing to user data:', error);
    callback(null);
  });
}

/**
 * Create a new chat conversation
 */
export async function createConversation(userId: string, title: string): Promise<string> {
  try {
    const conversationData: Omit<ChatConversation, 'id'> = {
      userId,
      title,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      messageCount: 0,
    };
    console.log('[Firestore] Creating conversation:', { userId, title });
    const docRef = await addDoc(collection(db, 'conversations'), conversationData);
    console.log('[Firestore] Conversation created with ID:', docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error('[Firestore] Error creating conversation:', error);
    console.error('[Firestore] Error code:', error.code);
    console.error('[Firestore] Error message:', error.message);
    throw error;
  }
}

/**
 * Get all conversations for a user
 */
export async function getUserConversations(userId: string): Promise<ChatConversation[]> {
  try {
    const q = query(
      collection(db, 'conversations'),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const conversations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatConversation));
    console.log('[Firestore] Loaded conversations:', conversations.length);
    return conversations;
  } catch (error) {
    console.error('[Firestore] Error loading conversations:', error);
    // If orderBy fails (no index), try without it
    try {
      const q = query(
        collection(db, 'conversations'),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);
      const conversations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatConversation));
      // Sort manually by updatedAt
      conversations.sort((a, b) => {
        const aTime = a.updatedAt?.toMillis?.() || 0;
        const bTime = b.updatedAt?.toMillis?.() || 0;
        return bTime - aTime;
      });
      return conversations;
    } catch (fallbackError) {
      console.error('[Firestore] Fallback query also failed:', fallbackError);
      return [];
    }
  }
}

/**
 * Save a message to a conversation
 */
export async function saveMessage(
  conversationId: string,
  userId: string,
  role: 'user' | 'model',
  text: string,
  tokensUsed?: number,
  type: 'text' | 'image' | 'file' = 'text',
  attachmentUrl?: string
): Promise<string> {
  const messageData: Omit<ChatMessage, 'id'> = {
    conversationId,
    userId,
    role,
    text,
    timestamp: serverTimestamp(),
    tokensUsed,
    type,
    attachmentUrl,
  };
  const docRef = await addDoc(collection(db, 'messages'), messageData);
  
  // Update conversation message count and updated timestamp
  const conversationRef = doc(db, 'conversations', conversationId);
  await updateDoc(conversationRef, {
    messageCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  
  return docRef.id;
}

/**
 * Get messages for a conversation
 */
export async function getConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const q = query(
    collection(db, 'messages'),
    where('conversationId', '==', conversationId),
    orderBy('timestamp', 'asc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ChatMessage));
}

/**
 * Record token usage for analytics
 */
export async function recordTokenUsage(
  userId: string,
  operationType: 'chat' | 'image_upload' | 'file_upload' | 'text_analysis',
  tokensUsed: number,
  conversationId?: string
): Promise<void> {
  const usageData: Omit<TokenUsage, 'id'> = {
    userId,
    operationType,
    tokensUsed,
    timestamp: serverTimestamp(),
    conversationId,
  };
  await addDoc(collection(db, 'tokenUsage'), usageData);
  
  // Update user's total tokens used
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, {
    tokensUsed: increment(tokensUsed),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Get token usage statistics for a user
 */
export async function getUserTokenUsage(userId: string): Promise<{
  total: number;
  byType: Record<string, number>;
}> {
  const q = query(
    collection(db, 'tokenUsage'),
    where('userId', '==', userId)
  );
  const snapshot = await getDocs(q);
  
  const byType: Record<string, number> = {};
  let total = 0;
  
  snapshot.docs.forEach(doc => {
    const data = doc.data() as TokenUsage;
    total += data.tokensUsed;
    byType[data.operationType] = (byType[data.operationType] || 0) + data.tokensUsed;
  });
  
  return { total, byType };
}

