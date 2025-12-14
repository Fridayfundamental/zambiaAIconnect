# Quick Start Guide

## 🚀 Get Running in 3 Steps

### Step 1: Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend && npm install && cd ..
```

### Step 2: Set Up Environment Variables

Create `backend/.env`:
```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini
PORT=3001
FRONTEND_URL=http://localhost:3000
```

Create `.env` in root (optional):
```env
VITE_API_URL=http://localhost:3001
```

### Step 3: Start Both Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

Visit `http://localhost:3000` 🎉

## 📝 Notes

- Backend runs on port 3001
- Frontend runs on port 3000
- Credits are stored in-memory (resets on server restart)
- Default starting credits: 3

For detailed setup, see [SETUP.md](./SETUP.md)

