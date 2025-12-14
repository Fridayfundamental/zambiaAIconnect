import { GoogleGenAI, Chat } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

// System instruction for Zambian context
const SYSTEM_INSTRUCTION = `You are kwachaAI, a helpful and intelligent AI assistant designed to help people in Zambia. 
You are knowledgeable about general topics, but also understand local context like Kwacha currency, Zambian geography, and culture.
Keep your answers concise and helpful to save the user's reading time.`;

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export class GeminiService {
  private chatSessions: Map<string, Chat> = new Map();

  /**
   * Get or create a chat session for a user
   */
  getChatSession(userId: string): Chat {
    if (!this.chatSessions.has(userId)) {
      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingBudget: 0 }, // Disable thinking for faster/cheaper responses
        },
      });
      this.chatSessions.set(userId, chat);
    }
    return this.chatSessions.get(userId)!;
  }

  /**
   * Send a message and stream the response
   */
  async *sendMessageStream(
    userId: string,
    message: string
  ): AsyncGenerator<string, void, unknown> {
    // Check if API key is set
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      console.error('GEMINI_API_KEY is not set or is using placeholder value');
      throw new Error('GEMINI_API_KEY_NOT_SET');
    }

    const chat = this.getChatSession(userId);
    
    try {
      const stream = await chat.sendMessageStream({ message });
      
      for await (const chunk of stream) {
        const textChunk = chunk.text || '';
        if (textChunk) {
          yield textChunk;
        }
      }
    } catch (error: any) {
      console.error('Error in Gemini service:', error);
      
      // Provide more specific error messages
      if (error.message?.includes('API_KEY') || error.message?.includes('401') || error.message?.includes('403')) {
        throw new Error('GEMINI_API_KEY_INVALID');
      }
      
      throw new Error(`Failed to get AI response: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Clear chat session for a user
   */
  clearSession(userId: string): void {
    this.chatSessions.delete(userId);
  }
}

export const geminiService = new GeminiService();

