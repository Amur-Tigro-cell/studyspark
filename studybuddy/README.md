# StudyBuddy

AI-assisted study workspace built with Vite + React. Generate summaries, cycle through flashcards, quiz yourself, and log every study sprint so progress compounds over time.

## Features
- **Account Access** – Local-first login & signup screens create a personal workspace with stored streaks, XP, and AI artifacts per user.
- **Smart Notes** – Type a topic to receive an instant explainer outline ready for deeper study.
- **Adaptive Flashcards** – Refresh question/answer cards for any topic or auto-import the latest AI notes, tag each as Easy or Hard, and let the spaced-repetition queue resurface tough cards right when they are due.
- **Micro Quizzes** – Pull a scenario-style multiple-choice check-in with instant score, correct-answer recap, weak-topic cues, and suggested next reps.
- **Progress Dashboard** – Tracks total study hours, completed topics, quiz averages, and suggests improvement areas.
- **Study Session Recorder** – Capture topic, minutes spent, quiz score, and date; entries persist locally (up to 50) for quick trend reviews.
- **Gamification System** – Earn XP, unlock themed badges, and maintain streak rewards automatically as you log sessions.
- **Secure Progress Vault** – Study sessions and XP history encrypt per account, automatically restoring after login so shared devices stay private.
- **Reminder Center** – Schedule daily goals, exams, and unfinished topics with snoozes, alerts, Notification API support, and auto-recurring pings for your daily study schedule.
- **Exam Planner** – Turn exam dates and daily availability into actionable study blocks so you always know what to review next.
- **Subject Manager** – Create subjects, attach topics with resource links, and track completion status per focus area.
- **AI Tutor Assistant** – Ask natural-language questions and receive step-by-step explanations with reminders and follow-up prompts.
- **Voice Explanations** – Let the tutor narrate responses aloud with a built-in text-to-speech control for hands-free studying.
- **Online Study Groups** – Spin up safe circles to share notes, discuss prompts, and exchange quiz questions.

## Getting Started
1. Install dependencies: `npm install`
2. Start the dev server: `npm run dev`
3. Open the logged URL (default http://localhost:5173) to access StudyBuddy.

## Scripts
- `npm run dev` – Launch Vite with hot reloading.
- `npm run build` – Create an optimized production build.
- `npm run preview` – Serve the built files locally.
- `npm run lint` – Run ESLint over the source.

## Deployment (Render)
Render can deploy StudyBuddy as a static site using the configuration in [render.yaml](../render.yaml):

1. Commit and push the latest code to GitHub (Render pulls directly from your repository).
2. In the Render dashboard, click **New → Blueprint** and point it at your repository; Render auto-detects [render.yaml](../render.yaml).
3. Review the generated service details. The blueprint uses `cd studybuddy && npm install && npm run build` for the build step and publishes the `studybuddy/dist` directory.
4. Click **Apply** to provision the static site. Render will run the build, host the assets, and add the SPA rewrite rule (`/* → /index.html`).
5. On subsequent pushes to the tracked branch, Render will rebuild and redeploy automatically.

## Study Session Logging
The Session Recorder card (Study page) stores the latest 50 entries in `localStorage` under the key `studybuddy.sessions.v1`. Each entry includes:
- Topic or goal you focused on
- Minutes spent in the sprint
- Quiz score percentage
- Date of the session (defaults to today)

Use the stats pill inside the card to monitor cumulative minutes and the rolling average quiz score.
