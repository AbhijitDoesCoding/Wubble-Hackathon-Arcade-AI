# Arcade AI 🎮

A mini arcade where music dynamically changes based on gameplay intensity using Wubble AI.

## Features
- **Adaptive Music Engine**: Calculates intensity based on danger, speed, and chaos.
- **Wubble API Integration**: Generates/selects tracks matching the gameplay mood.
- **Two Games**:
    - **Pac-Man Lite**: Ghost distance drives tension.
    - **Dodger**: Survival and speed drive chaotic beats.
- **Visual Intensity Feedback**: Real-time HUD showing current intensity tier.

## Tech Stack
- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express
- **AI**: Wubble API (Mocked by default)

## Getting Started

### 1. Start the Backend
```bash
cd backend
npm install
node server.js
```
*Port: 5000*

### 2. Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
*Port: 5173*

### 3. Wubble API Key (Optional)
Add your Wubble API key to `backend/.env` to enable real music generation:
```
WUBBLE_API_KEY=your_actual_key
```

## How it Works
1. Each game calculates `intensity = (danger * 0.5) + (speed * 0.3) + (chaos * 0.2)`.
2. The `MusicProvider` monitors the intensity.
3. When intensity crosses a threshold (Calm -> Suspense -> Intense -> Boss), it sends a prompt to the backend.
4. The backend calls Wubble AI to get a track matching that prompt.
5. The frontend cross-fades the new track for a seamless transition.
