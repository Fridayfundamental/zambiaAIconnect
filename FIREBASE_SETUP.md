# Firebase Setup Guide

This app now uses Firebase Firestore for persistent data storage. Follow these steps to set up Firebase:

## 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select an existing project
3. Follow the setup wizard

## 2. Enable Authentication

1. In Firebase Console, go to **Authentication** > **Sign-in method**
2. Enable **Email/Password** provider
3. Click "Save"

## 3. Create Firestore Database

1. In Firebase Console, go to **Firestore Database**
2. Click "Create database"
3. Start in **test mode** (for development) or **production mode** (with security rules)
4. Select a location closest to your users

## 4. Set Up Security Rules (Important!)

Go to **Firestore Database** > **Rules** and paste these rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Conversations - users can only access their own
    match /conversations/{conversationId} {
      allow read, write: if request.auth != null && 
        resource.data.userId == request.auth.uid;
      allow create: if request.auth != null && 
        request.resource.data.userId == request.auth.uid;
    }
    
    // Messages - users can only access messages in their conversations
    match /messages/{messageId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && 
        request.resource.data.userId == request.auth.uid;
      allow update, delete: if request.auth != null && 
        resource.data.userId == request.auth.uid;
    }
    
    // Token usage - users can only access their own
    match /tokenUsage/{usageId} {
      allow read: if request.auth != null && 
        resource.data.userId == request.auth.uid;
      allow create: if request.auth != null && 
        request.resource.data.userId == request.auth.uid;
    }
  }
}
```

**Important:** After setting up these rules, you may need to create a Firestore index for the conversations query. If you see an error about a missing index:

1. Go to Firebase Console > Firestore Database > Indexes
2. Click "Create Index"
3. Collection ID: `conversations`
4. Fields to index:
   - `userId` (Ascending)
   - `updatedAt` (Descending)
5. Click "Create"

Alternatively, the app will automatically fall back to a simpler query if the index is missing.

Click "Publish" to save the rules.

## 5. Get Firebase Configuration

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Scroll down to "Your apps" section
3. Click the web icon (`</>`) to add a web app
4. Register your app with a nickname (e.g., "kwachaAI")
5. Copy the configuration values

## 6. Add Environment Variables

Create or update your `.env` file in the root directory:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id

# Backend API URL (optional)
VITE_API_URL=http://localhost:3001
```

Replace the values with your actual Firebase configuration.

## 7. Test the Setup

1. Start your app: `npm run dev`
2. Try signing up with a new account
3. Check Firebase Console > Firestore Database to see if a `users` collection was created
4. Check Firebase Console > Authentication to see if the user was created

## How It Works

- **Firestore** stores user credits and account data persistently
- **Firebase Auth** handles user authentication
- The app syncs credits in real-time using Firestore listeners
- If Firestore is unavailable, the app falls back to the backend API

## Troubleshooting

### "Missing or insufficient permissions" error
- Make sure you've set up Firestore security rules (Step 4)
- Ensure the rules allow authenticated users to read/write their own data

### Environment variables not loading
- Make sure your `.env` file is in the root directory
- Restart your development server after adding environment variables
- Check that variable names start with `VITE_`

### Firestore not connecting
- Verify your Firebase config values in `.env`
- Check browser console for Firebase errors
- Ensure Firestore is enabled in Firebase Console

