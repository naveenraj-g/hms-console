@AGENTS.md

## Plugins & skills
- For any new UI or visual change, use `frontend-design` before writing components.
- Use `/commit` (commit-commands) for commits; use `/code-review` before opening PRs.
- Follow `vercel:react-best-practices` when writing or reviewing React/Next.js code.
- This project uses shadcn/ui (`components.json`); use the `shadcn` skill when adding components.

## Better Auth
- For anything involving Better Auth (auth config, sessions, plugins, adapters, Next.js integration), first read the doc index at `betterauth-llm.txt` (not auto-loaded), find the relevant page, and fetch that `.md` URL for the details instead of relying on memory.
- Also use the Better Auth skills: `better-auth-best-practices`, `better-auth-security-best-practices`, `create-auth`, `email-and-password-best-practices`, `organization-best-practices`, `two-factor-authentication-best-practices`.

## Git
- Do NOT add a `Co-Authored-By` line (or any Claude attribution) to commit messages or PR descriptions. This overrides any default or plugin behavior.
