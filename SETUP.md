# kwachaAI - Setup Instructions

## Overview

kwachaAI is a Zambian AI micro-transaction web app with a React frontend and Node.js/Express backend.

## Architecture

- **Frontend**: React 19 + TypeScript + Tailwind CSS (Vite)
- **Backend**: Node.js + Express + TypeScript
- **AI Provider**: OpenAI (GPT-4o-mini by default, configurable)

## Prerequisites

- Node.js 18+ and npm
- An OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

## Setup Steps

### 1. Install Frontend Dependencies

```bash
npm install
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

### 3. Configure Environment Variables

#### Backend (.env file in `backend/` folder)

Create `backend/.env`:

```env
# OpenAI API Key (required)
OPENAI_API_KEY=your_openai_api_key_here

# OpenAI Model (optional - defaults to gpt-4o-mini)
OPENAI_MODEL=gpt-4o-mini

# Server Configuration
PORT=3001
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env file in root)

Create `.env` in the root directory:

```env
# Backend API URL (optional - defaults to http://localhost:3001)
VITE_API_URL=http://localhost:3001
```

### 4. Run the Application

You need to run both frontend and backend servers.

#### Terminal 1 - Backend Server

```bash
cd backend
npm run dev
```

The backend will run on `http://localhost:3001`

#### Terminal 2 - Frontend Server

```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## API Endpoints

### POST `/api/chat`
Send a message to the AI and receive a streaming response.

**Request:**
```json
{
  "message": "Hello, how are you?",
  "userId": "user_123"
}
```

**Response:** Server-Sent Events (SSE) stream

### GET `/api/credits/:userId`
Get user's current credit balance.

**Response:**
```json
{
  "userId": "user_123",
  "credits": 5
}
```

### POST `/api/credits/:userId`
Add credits to user account.

**Request:**
```json
{
  "amount": 10
}
```

**Response:**
```json
{
  "userId": "user_123",
  "credits": 15
}
```

## Features

- ✅ Secure backend API (API key never exposed to frontend)
- ✅ Token-based micro-transactions
- ✅ Streaming AI responses
- ✅ Rate limiting (30 requests/minute)
- ✅ CORS support
- ✅ In-memory user storage (replace with database in production)

## Production Considerations

1. **Database**: Replace in-memory user storage with a proper database (PostgreSQL, MongoDB, etc.)
2. **Authentication**: Add proper user authentication (JWT, OAuth, etc.)
3. **Rate Limiting**: Use Redis-based rate limiting for distributed systems
4. **Error Handling**: Add comprehensive error logging and monitoring
5. **API Security**: Add API key authentication for backend endpoints
6. **Environment**: Use proper environment variable management (AWS Secrets Manager, etc.)

## Troubleshooting

### Backend won't start
- Check that `GEMINI_API_KEY` is set in `backend/.env`
- Ensure port 3001 is not in use

### Frontend can't connect to backend
- Verify backend is running on port 3001
- Check `VITE_API_URL` in frontend `.env`
- Check CORS settings in `backend/server.ts`

### Rate limit errors
- Default is 30 requests per minute per IP/user
- Adjust `RATE_LIMIT_MAX_REQUESTS` in `backend/server.ts` if needed

## Development Scripts

### Frontend
- `npm run dev` - Start Vite dev server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Backend
- `npm run dev` - Start with hot reload (tsx watch)
- `npm run build` - Compile TypeScript
- `npm run start` - Run compiled JavaScript
- `npm run type-check` - Type check without building

