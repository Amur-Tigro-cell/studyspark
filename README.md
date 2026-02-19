# StudySpark

Full-stack study OS powered by Vite + React with AI helpers, adaptive flashcards, XP tracking, and a Render-ready deployment config.

## Highlights
- **Unified workspace**: Notes, flashcards, quizzes, reminders, planner, and streak dashboards live side-by-side.
- **AI-driven flows**: Generates outlines, quiz questions, and study suggestions tailored to each topic.
- **Gamification**: XP, level-up toasts, streak rewards, and badges to keep motivation high.
- **Focus Mode**: Animated Pomodoro-style timer with quick toggles for breaks vs. deep work.
- **Local-first data**: Sessions, goals, and reminders persist offline; syncing hooks ready for future APIs.


Open the Vite URL (usually http://localhost:5173).
Build & Preview
npm run build   # production bundle in dist
npm run preview # serve the production build locally

Deploy on Render
Push to GitHub.
In Render, choose New → Blueprint, select this repo, and confirm the render.yaml plan.
Render will run cd studybuddy && npm install && npm run build and serve studybuddy/dist as a static site with SPA rewrites.
Every new push redeploys automatically.
Project Structure
studybuddy/ – Source code, Vite config, and README with deeper docs.
render.yaml – Render blueprint for automatic static hosting.
.github/ – Workspace notes and instructions.
Happy studying!## Deploy on Render

Push to GitHub.
In Render, choose New → Blueprint, select this repo, and confirm the render.yaml plan.
Render will run cd studybuddy && npm install && npm run build and serve studybuddy/dist as a static site with SPA rewrites.
Every new push redeploys automatically.
Project Structure
studybuddy/ – Source code, Vite config, and README with deeper docs.
render.yaml – Render blueprint for automatic static hosting.
.github/ – Workspace notes and instructions.
