# Weightlifting Tracker PWA

A mobile-first weightlifting tracker built with the MERN stack and Tailwind CSS.

## Features
- Mobile-optimized UI
- Categorized exercises by muscle group
- Add new exercises through a modal
- Log workout sets (weight and reps)
- Progress tracking with charts
- Progressive Web App (PWA) support

## Tech Stack
- **Frontend:** React (Vite), Tailwind CSS, Recharts, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose
- **PWA:** vite-plugin-pwa

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v20.19+ recommended)
- [MongoDB](https://www.mongodb.com/) (running on `localhost:27017` or configured via `.env`)

### Installation
1. Install all dependencies:
   ```bash
   npm run install-all
   ```

2. (Optional) Configure MongoDB URI in `server/.env`.

### Running the App
Start both server and client in development mode:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173` and the backend at `http://localhost:5001`.

## Structure
- `client/`: React frontend
- `server/`: Express backend
