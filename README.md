# LiftTracker (Static PWA)

A mobile-first, standalone weightlifting tracker that stores all your data directly in your browser's `localStorage`. No database or login required.

## Features
- **Categorized Exercise Management:** Add exercises and target muscle groups.
- **Workout Builder:** Create custom sequences of exercises.
- **Smart Recommendations:** Automatically suggests weight increases (5 lbs) if you hit your target reps, or decreases if you drop below 6 reps.
- **Progress Tracking:** Interactive charts showing weight and reps over time for every exercise.
- **Active Workout Mode:** Guided sessions that step you through your selected routine.
- **Privacy First:** Your data never leaves your device.

## Files
- `index.html`: Structure and UI components.
- `style.css`: Modern, mobile-optimized design with dark mode support.
- `script.js`: App logic, navigation, and data persistence.

## How to Run
1. Simply open `index.html` in any modern web browser.
2. To host it, push these three files to any static hosting service like **GitHub Pages**, **Netlify**, or **Vercel**.

## Tech Used
- **Vanilla JavaScript:** Fast and lightweight logic.
- **CSS Variables:** Theming and responsiveness.
- **Chart.js:** Data visualization via CDN.
- **Lucide Icons:** Beautiful vector icons via CDN.
- **LocalStorage API:** Persistent data storage.
