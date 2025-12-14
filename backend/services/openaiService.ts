import OpenAI from 'openai';

// Initialize OpenAI client with trimmed API key
const getApiKey = () => {
  const rawKey = process.env.OPENAI_API_KEY;
  if (!rawKey) {
    console.warn('[OpenAI] WARNING: OPENAI_API_KEY is not set in environment variables');
    return '';
  }
  // Trim whitespace and newlines
  const key = rawKey.trim().replace(/\n/g, '').replace(/\r/g, '');
  if (!key) {
    console.warn('[OpenAI] WARNING: OPENAI_API_KEY is empty after trimming');
    return '';
  }
  // Log first few chars for debugging (safe to log)
  console.log('[OpenAI] API key loaded, length:', key.length, 'starts with:', key.substring(0, 10) + '...');
  return key;
};

// Initialize client lazily to ensure env vars are loaded
let openaiInstance: OpenAI | null = null;
const getOpenAIClient = () => {
  if (!openaiInstance) {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY_NOT_SET');
    }
    openaiInstance = new OpenAI({
      apiKey: apiKey,
    });
  }
  return openaiInstance;
};

// System instruction for Zambian context
const SYSTEM_INSTRUCTION = `You are kwachaAI, a helpful and intelligent AI assistant designed to help people in Zambia. 
You are knowledgeable about general topics, but also understand local context like Kwacha currency, Zambian geography, and culture.
Keep your answers concise and helpful to save the user's reading time.`;

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class OpenAIService {
  private chatHistories: Map<string, ChatMessage[]> = new Map();

  /**
   * Get or initialize chat history for a user
   */
  private getChatHistory(userId: string): ChatMessage[] {
    if (!this.chatHistories.has(userId)) {
      this.chatHistories.set(userId, []);
    }
    return this.chatHistories.get(userId)!;
  }

  /**
   * Add message to chat history
   */
  private addToHistory(userId: string, role: 'user' | 'assistant', content: string): void {
    const history = this.getChatHistory(userId);
    history.push({ role, content });
    
    // Keep only last 20 messages to avoid token limit issues
    if (history.length > 20) {
      history.shift();
    }
  }

  /**
   * Send a message and stream the response
   */
  async *sendMessageStream(
    userId: string,
    message: string
  ): AsyncGenerator<string, void, unknown> {
    // Check if API key is set
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      console.error('OPENAI_API_KEY is not set or is using placeholder value');
      console.error('Current value:', process.env.OPENAI_API_KEY ? 'SET (but invalid)' : 'NOT SET');
      throw new Error('OPENAI_API_KEY_NOT_SET');
    }
    
    // Log key info for debugging (first 10 chars only for security)
    console.log('[OpenAI] Using API key:', apiKey.substring(0, 10) + '...');
    console.log('[OpenAI] Key length:', apiKey.length);

    const history = this.getChatHistory(userId);
    
    // Add user message to history
    this.addToHistory(userId, 'user', message);

    try {
      // Create the messages array with system instruction and history
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: SYSTEM_INSTRUCTION,
        },
        ...history.map(msg => ({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content,
        })),
      ];

      // Stream response from OpenAI
      const openai = getOpenAIClient();
      const stream = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: messages as OpenAI.Chat.Completions.ChatCompletionMessageParam[],
        stream: true,
        temperature: 0.7,
        max_tokens: 1000,
      });

      let fullResponse = '';

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          fullResponse += content;
          yield content;
        }
      }

      // Add assistant response to history
      if (fullResponse) {
        this.addToHistory(userId, 'assistant', fullResponse);
      }
    } catch (error: any) {
      console.error('[OpenAI] Error in OpenAI service:', error);
      console.error('[OpenAI] Error status:', error.status);
      console.error('[OpenAI] Error message:', error.message);
      console.error('[OpenAI] Error code:', error.code);
      console.error('[OpenAI] Error type:', error.type);
      
      // Provide more specific error messages
      if (error.message?.includes('API_KEY') || 
          error.status === 401 || 
          error.status === 403 || 
          error.code === 'invalid_api_key' ||
          error.type === 'invalid_request_error') {
        console.error('[OpenAI] API key validation failed');
        console.error('[OpenAI] Current API key (first 10 chars):', getApiKey().substring(0, 10));
        throw new Error('OPENAI_API_KEY_INVALID');
      }
      
      if (error.status === 429) {
        throw new Error('OPENAI_RATE_LIMIT_EXCEEDED');
      }
      
      throw new Error(`Failed to get AI response: ${error.message || 'Unknown error'}`);
    }
  }

  /**
   * Clear chat history for a user
   */
  clearSession(userId: string): void {
    this.chatHistories.delete(userId);
  }

  /**
   * Get chat history for a user (for debugging)
   */
  getHistory(userId: string): ChatMessage[] {
    return this.getChatHistory(userId);
  }
}

export const openaiService = new OpenAIService();

