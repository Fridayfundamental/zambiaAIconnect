# Fix OpenAI API Key Error

If you're seeing "Server configuration error: Invalid OpenAI API key", follow these steps:

## Step 1: Verify Your API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in to your OpenAI account
3. Check if your API key is still active
4. If it's revoked or expired, create a new one

## Step 2: Update the Backend .env File

1. Open `backend/.env` file
2. Make sure the API key is on a single line with no spaces:
   ```env
   OPENAI_API_KEY=sk-proj-your-actual-key-here
   ```
3. **Important**: 
   - No quotes around the key
   - No spaces before or after the `=`
   - The entire key should be on one line
   - Make sure there are no hidden characters

## Step 3: Restart the Backend Server

After updating the `.env` file:

1. Stop the backend server (Ctrl+C in the terminal)
2. Start it again:
   ```bash
   cd backend
   npm run dev
   ```

## Step 4: Test the Connection

The backend will show a warning if the key is missing. If you see:
- `⚠️  WARNING: OPENAI_API_KEY not set` → The key isn't being read
- No warning but still getting errors → The key might be invalid

## Common Issues:

1. **Key has trailing spaces**: Remove any spaces at the end
2. **Key is incomplete**: Make sure you copied the entire key
3. **Key expired**: Create a new key from OpenAI dashboard
4. **Wrong key format**: Should start with `sk-` or `sk-proj-`

## Quick Test:

You can test if your key works by running:
```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer YOUR_API_KEY_HERE"
```

If you get a list of models, your key is valid!

