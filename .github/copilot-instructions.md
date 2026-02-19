- [x] Verify that the copilot-instructions.md file in the .github directory is created. (Checklist initialized.)
- [x] Clarify Project Requirements. (User requested a Vite React app via `npm create vite@latest studybuddy`.)
- [x] Scaffold the Project. (Used project setup helper and ran `npm create vite@latest studybuddy`.)
- [x] Customize the Project. (Built StudyBuddy UI, AI tools, and the new study session tracker.)
- [x] Install Required Extensions. (No additional extensions required beyond defaults.)
- [x] Compile the Project. (`npm install` and `npm run build` succeed.)
- [x] Create and Run Task. (.vscode/tasks.json registers "npm: dev" for local runs.)
- [x] Launch the Project. (`npm run dev` executed per user request.)
- [x] Ensure Documentation is Complete. (README and this file updated on Feb 19, 2026.)

## Execution Guidelines
- Track progress with the workspace todo tool and update statuses before starting new phases.
- Keep communication concise; summarize command results instead of pasting full logs.
- If a step is skipped, note it briefly (e.g., "No extensions needed").

## Development Rules
- Work from the repository root unless instructed otherwise and prefer tooling over manual commands.
- Avoid adding media or external links unless explicitly requested; note any placeholders.
- Only use the VS Code API tool for extension projects and follow any extra rules returned by project setup helpers.

## Folder Creation Rules
- Treat the current workspace directory as the project root.
- Use the existing folder unless the user explicitly requests a new one (aside from `.vscode`).
- When running commands, prefer forms that keep the working directory at `.`.

## Extension Installation Rules
- Install only the extensions listed by the project setup information.

## Project Content Rules
- Default to a "Hello World" scaffold if the user omits requirements.
- Ensure every generated component serves the requested workflow; ask for clarification when in doubt.
- Call out placeholders that should be swapped for real assets later.

## Task Completion Rules
- Work is complete when the project scaffolds and builds cleanly, this instructions file exists, README is current, and the user has clear launch/debug steps.
- Update the plan before starting any new major task.

- Work through each checklist item systematically.
- Keep communication concise and focused.
- Follow development best practices.
