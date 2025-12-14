import { Router, Request, Response } from 'express';
import { openaiService } from '../services/openaiService.js';

const router = Router();

// In-memory user storage (replace with database in production)
interface User {
  userId: string;
  credits: number;
}

const users: Map<string, User> = new Map();

// Initialize user if doesn't exist
function getUser(userId: string): User {
  if (!users.has(userId)) {
    users.set(userId, { userId, credits: 100 }); // Default 100 free tokens
  }
  return users.get(userId)!;
}

// Deduct credit from user
function deductCredit(userId: string): boolean {
  const user = getUser(userId);
  if (user.credits <= 0) {
    return false;
  }
  user.credits -= 1;
  return true;
}

// Add credits to user (for top-up functionality)
export function addCredits(userId: string, amount: number): void {
  const user = getUser(userId);
  user.credits += amount;
}

// Get user credits
export function getUserCredits(userId: string): number {
  return getUser(userId).credits;
}

interface ChatRequest {
  message: string;
  userId: string;
}

/**
 * POST /api/chat
 * Stream AI response and deduct token
 */
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { message, userId }: ChatRequest = req.body;

    // Validation
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'UserId is required' });
    }

    // Check and deduct credits
    const user = getUser(userId);
    if (user.credits <= 0) {
      return res.status(402).json({ 
        error: 'Insufficient credits',
        credits: user.credits 
      });
    }

    // Set up streaming response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

    let hasDeducted = false;
    let hasStarted = false;

    try {
      // Stream response from OpenAI
      for await (const chunk of openaiService.sendMessageStream(userId, message)) {
        if (!hasStarted) {
          // Deduct credit only after first successful chunk
          if (!hasDeducted) {
            deductCredit(userId);
            hasDeducted = true;
          }
          hasStarted = true;
        }
        
        // Send chunk as SSE
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      }

      // Send completion signal
      res.write(`data: ${JSON.stringify({ done: true, credits: getUserCredits(userId) })}\n\n`);
      res.end();
    } catch (error: any) {
      // If error occurred after deduction, we can't refund easily
      // In production, you might want to implement a refund mechanism
      console.error('Streaming error:', error);
      
      let errorMessage = 'Failed to get AI response';
      if (error.message === 'OPENAI_API_KEY_NOT_SET') {
        errorMessage = 'Server configuration error: OpenAI API key not set';
      } else if (error.message === 'OPENAI_API_KEY_INVALID') {
        errorMessage = 'Server configuration error: Invalid OpenAI API key';
      } else if (error.message === 'OPENAI_RATE_LIMIT_EXCEEDED') {
        errorMessage = 'Rate limit exceeded. Please try again later.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
      res.end();
    }
  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/credits/:userId
 * Get user's current credit balance
 */
router.get('/credits/:userId', (req: Request, res: Response) => {
  const { userId } = req.params;
  const credits = getUserCredits(userId);
  res.json({ userId, credits });
});

/**
 * POST /api/credits/:userId
 * Add credits to user (for top-up)
 */
router.post('/credits/:userId', (req: Request, res: Response) => {
  const { userId } = req.params;
  const { amount } = req.body;

  if (!amount || typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount is required' });
  }

  addCredits(userId, amount);
  res.json({ userId, credits: getUserCredits(userId) });
});

export default router;

