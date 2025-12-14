import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Emergency function to force set user credits to 100
 * Call this from browser console: window.force100Credits()
 */
export async function forceSetCreditsTo100(userId: string): Promise<void> {
  const userRef = doc(db, 'users', userId);
  
  try {
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        credits: 100,
        updatedAt: serverTimestamp(),
      });
      console.log('✅ Successfully set credits to 100');
    } else {
      await setDoc(userRef, {
        userId,
        credits: 100,
        tokensUsed: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      console.log('✅ Created user with 100 credits');
    }
  } catch (error) {
    console.error('❌ Error setting credits:', error);
    throw error;
  }
}

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).force100Credits = async () => {
    // Get user ID from Firebase auth if available
    const { getAuth } = await import('../firebase');
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (user) {
      await forceSetCreditsTo100(user.uid);
      alert('Credits set to 100! Refreshing page...');
      window.location.reload();
    } else {
      const userId = prompt('Enter your user ID (check Firebase Console or browser console)');
      if (userId) {
        await forceSetCreditsTo100(userId);
        alert('Credits set to 100! Refreshing page...');
        window.location.reload();
      }
    }
  };
  
  console.log('💡 If credits are stuck at 0, run: force100Credits() in the console');
}

