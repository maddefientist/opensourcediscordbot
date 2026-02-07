# Contributing to SlopeGuardian

Thanks for improving SlopeGuardian.

## Ground Rules

- Be respectful and follow `CODE_OF_CONDUCT.md`.
- Do not commit secrets, tokens, private keys, or infrastructure identifiers.
- For security bugs, use `SECURITY.md` instead of public issues.

## Local Setup

```bash
npm install
cp .env.example .env
npm run build
npm run deploy-commands
npm start
```

## Development Workflow

1. Fork or create a feature branch from `main`.
2. Make focused changes with clear commit messages.
3. Run `npm run build` before opening a PR.
4. Open a PR using the provided template.

## Pull Request Expectations

- Explain the problem and the approach.
- Include any user-facing behavior changes.
- Update docs when commands/config/features change.
- Keep PRs scoped and reviewable.

## Commit Guidance

Preferred style:

- `feat: add ...`
- `fix: resolve ...`
- `docs: update ...`
- `refactor: simplify ...`

## Good First Contributions

- Bug fixes in command handling
- Documentation improvements
- Better error messages and edge-case handling
- Additional tests and CI checks
