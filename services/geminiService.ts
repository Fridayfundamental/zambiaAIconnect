import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// System instruction to give the AI a helpful persona
const SYSTEM_INSTRUCTION = `You are kwachaAI, a helpful and intelligent AI assistant designed to help people in Zambia. 
You are knowledgeable about general topics, but also understand local context like Kwacha currency, Zambian geography, and culture.
Keep your answers concise and helpful to save the user's reading time.`;

export const createChatSession = (): Chat => {
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      thinkingConfig: { thinkingBudget: 0 } // Disable thinking for faster/cheaper responses
    },
  });
};

export const sendMessageToGemini = async (
  chat: Chat, 
  message: string
): Promise<AsyncIterable<GenerateContentResponse>> => {
  try {
    const streamResult = await chat.sendMessageStream({ message });
    return streamResult;
  } catch (error) {
    console.error("Error sending message to Gemini:", error);
    throw error;
  }
};