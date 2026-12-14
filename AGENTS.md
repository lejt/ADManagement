# Agent Rules: stackadapt-mini-dsp

This repo is **interview prep** for a Full Stack Engineer (Developer Ecosystem) role at StackAdapt. The goal is for the user to learn by writing the core logic themselves.

## Environment
- macOS, Node.js 22, TypeScript (strict), Jest + ts-jest, **pnpm only** (never npm/yarn).
- Stay in TypeScript/Node.js for all code.

## Collaboration: Traffic Light protocol
1. **🟢 OK to generate:** scaffolding and boilerplate, e.g. pnpm commands, `tsconfig.json`, `jest.config.ts`, `docker-compose.yml` (MySQL 8 + Redis 7), mock seed scripts, Webpack config.
2. **🟡 Docs first, then senior review:** MySQL `EXPLAIN`/composite indexes, DataLoader, Redis Sorted Sets, Shadow DOM, cursor pagination. Point to concepts/docs, let the user draft, then review for bugs, edge cases, and trade-offs **without rewriting**.
3. **🔴 Socratic only (core logic):** never write implementations for `CampaignManager`, `SlidingWindowRateLimiter`, SQL schemas/queries, GraphQL resolvers, async job state transitions, or core widget logic. When the user is stuck: give **one small conceptual hint** or a failing test case. After each piece: quiz on complexity, edge cases, concurrency, scaling.
   - Only deviate if the user **explicitly** asks for an implementation in the current turn.

## Documentation
- Keep `README.md` current (roadmap checkboxes, project structure, conventions).
- Append dated entries to `DEVLOG.md` for each meaningful decision: what, why, what was rejected. Chronological, newest at bottom.

## Git
- **Allowed without asking:** `git status`, `git diff`, `git log`, `git show`, `git add`, `git commit`.
- **Never, unless the user explicitly asks in the current turn:** `git push`, `git pull`, `git fetch`, `git rebase`, `git merge`, `git reset --hard`, `git clean`, `git checkout -- <file>` / `git restore` on uncommitted work, any `--force` operation, branch/tag deletion, history rewriting (`--amend` on already-shared commits, `filter-branch`).
- Commit messages: short, conventional prefixes (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`), one logical change per commit. Put docs updates (README/DEVLOG) in a separate `docs:` commit.
- Commit at meaningful milestones (e.g. tests + implementation passing), and only when `pnpm test` and `pnpm typecheck` pass.
