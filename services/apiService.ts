import { auth } from '../firebase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Check if backend is running
export async function checkBackendHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(3000), // 3 second timeout
    });
    return response.ok;
  } catch (error) {
    console.error('[API] Backend health check failed:', error);
    return false;
  }
}

export interface ChatResponse {
  text?: string;
  done?: boolean;
  error?: string;
  credits?: number;
}

/**
 * Get or create a user ID (stored in localStorage)
 */
export function getUserId(): string {
  let userId = localStorage.getItem('kwacha_ai_user_id');
  if (!userId) {
    userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('kwacha_ai_user_id', userId);
  }
  return userId;
}

async function authHeaders() {
  const token = await auth.currentUser?.getIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Send a message to the AI and stream the response
 */
export async function* sendChatMessage(
  message: string,
  onChunk?: (chunk: string) => void
): AsyncGenerator<string, void, unknown> {
  const userId = auth.currentUser?.uid || getUserId();
  
  console.log('[API] Sending message to:', `${API_BASE_URL}/api/chat`);
  console.log('[API] User ID:', userId);
  
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(await authHeaders()),
      },
      body: JSON.stringify({ message, userId }),
    });
  } catch (error: any) {
    console.error('[API] Fetch error:', error);
    if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
      throw new Error('Backend server is not running. Please start the backend server with: cd backend && npm run dev');
    }
    throw error;
  }

  if (!response.ok) {
    if (response.status === 402) {
      const data = await response.json();
      throw new Error('INSUFFICIENT_CREDITS');
    }
    if (response.status === 429) {
      throw new Error('RATE_LIMIT_EXCEEDED');
    }
    
    // Try to get error message from response
    let errorMessage = `API error: ${response.statusText}`;
    try {
      const data = await response.json();
      if (data.error) {
        errorMessage = data.error;
      }
    } catch {
      // If response is not JSON, use status text
    }
    
    throw new Error(errorMessage);
  }

  if (!response.body) {
    throw new Error('No response body');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data: ChatResponse = JSON.parse(line.slice(6));
            
            if (data.error) {
              throw new Error(data.error);
            }
            
            if (data.text) {
              yield data.text;
              onChunk?.(data.text);
            }
            
            if (data.done && data.credits !== undefined) {
              // Update credits in localStorage
              localStorage.setItem('zac_credits', data.credits.toString());
            }
          } catch (e) {
            // Skip invalid JSON lines
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Get user's current credit balance from backend
 */
export async function getUserCredits(): Promise<number> {
  const userId = auth.currentUser?.uid || getUserId();
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/credits/${userId}`, {
      headers: {
        ...(await authHeaders()),
      },
    });
    if (!response.ok) {
      throw new Error('Failed to fetch credits');
    }
    const data = await response.json();
    return data.credits || 0;
  } catch (error) {
    console.error('Error fetching credits:', error);
    // Fallback to localStorage
    const saved = localStorage.getItem('zac_credits');
    return saved ? parseInt(saved, 10) : 0;
  }
}

/**
 * Add credits to user account (for top-up)
 */
export async function addCredits(amount: number): Promise<number> {
  const userId = auth.currentUser?.uid || getUserId();
  
  const response = await fetch(`${API_BASE_URL}/api/credits/${userId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(await authHeaders()),
    },
    body: JSON.stringify({ amount }),
  });

  if (!response.ok) {
    throw new Error('Failed to add credits');
  }

  const data = await response.json();
  localStorage.setItem('zac_credits', data.credits.toString());
  return data.credits;
}

