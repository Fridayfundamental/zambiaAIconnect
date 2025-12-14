# OpenAI API Integration

## ✅ Migration Complete

The backend has been successfully migrated from Google Gemini to OpenAI API.

## What Changed

### Backend Changes

1. **Package Dependencies**
   - Removed: `@google/genai`
   - Added: `openai` (v4.67.0)

2. **Service Layer**
   - Created: `backend/services/openaiService.ts`
   - Removed: `backend/services/geminiService.ts` (can be deleted)
   - Features:
     - Chat history management per user
     - Streaming responses
     - Error handling for API key issues
     - Rate limit handling

3. **Routes**
   - Updated `backend/routes/ai.ts` to use `openaiService` instead of `geminiService`
   - Error messages updated for OpenAI-specific errors

4. **Environment Variables**
   - Changed: `GEMINI_API_KEY` → `OPENAI_API_KEY`
   - Added: `OPENAI_MODEL` (optional, defaults to `gpt-4o-mini`)

### Features

- ✅ **Streaming Responses**: Real-time streaming using OpenAI's streaming API
- ✅ **Chat History**: Maintains conversation context per user (last 20 messages)
- ✅ **Model Selection**: Configurable via `OPENAI_MODEL` env variable
- ✅ **Error Handling**: Specific error messages for API key and rate limit issues
- ✅ **Token Management**: Same credit system, now works with OpenAI

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Update `backend/.env`:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
PORT=3001
FRONTEND_URL=http://localhost:3000
```

### 3. Get OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Sign up or log in
3. Create a new API key
4. Copy and paste it into your `.env` file

### 4. Available Models

You can use any OpenAI chat model:
- `gpt-4o-mini` (default, cost-effective)
- `gpt-4o` (more capable)
- `gpt-4-turbo` (high performance)
- `gpt-3.5-turbo` (legacy, cheaper)

## API Differences

### OpenAI vs Gemini

| Feature | Gemini | OpenAI |
|--------|--------|--------|
| Streaming | ✅ | ✅ |
| Chat History | Session-based | Message array |
| System Instructions | ✅ | ✅ |
| Error Handling | ✅ | ✅ |
| Rate Limits | ✅ | ✅ |

### Chat History

OpenAI uses a message array format:
```typescript
[
  { role: 'system', content: '...' },
  { role: 'user', content: 'Hello' },
  { role: 'assistant', content: 'Hi there!' }
]
```

The service automatically maintains this history per user.

## Testing

1. Start the backend:
   ```bash
   cd backend
   npm run dev
   ```

2. Test the endpoint:
   ```bash
   curl -X POST http://localhost:3001/api/chat \
     -H "Content-Type: application/json" \
     -d '{"message": "Hello", "userId": "test123"}'
   ```

3. Check browser console for any errors

## Troubleshooting

### "OPENAI_API_KEY_NOT_SET"
- Make sure `OPENAI_API_KEY` is set in `backend/.env`
- Restart the backend server after updating `.env`

### "OPENAI_API_KEY_INVALID"
- Verify your API key is correct
- Check if you have credits in your OpenAI account
- Ensure the key has proper permissions

### "OPENAI_RATE_LIMIT_EXCEEDED"
- You've hit OpenAI's rate limit
- Wait a moment and try again
- Consider upgrading your OpenAI plan

### Streaming Issues
- Check browser console for errors
- Verify backend is running on port 3001
- Check CORS settings if accessing from different origin

## Cost Considerations

OpenAI pricing (as of 2024):
- `gpt-4o-mini`: ~$0.15 / 1M input tokens, ~$0.60 / 1M output tokens
- `gpt-4o`: ~$2.50 / 1M input tokens, ~$10 / 1M output tokens

The default `gpt-4o-mini` is cost-effective for most use cases.

## Next Steps

- [ ] Delete old `geminiService.ts` file (optional cleanup)
- [ ] Update production environment variables
- [ ] Monitor OpenAI usage and costs
- [ ] Consider implementing response caching for common queries

