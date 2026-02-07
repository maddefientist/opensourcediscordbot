# SlopeGuardian

Open-source Discord captcha and entry verification bot for communities that need anti-bot protection without paid lock-in.

This repository is currently being prepared in a private hardening phase before wider public release.

## Why SlopeGuardian

- Free and self-hosted alternative to paid verification bots
- Captcha-based member entry flow to reduce raid and bot joins
- Multi-guild architecture with per-server settings
- Built with TypeScript, discord.js, SQLite, and structured logging

## Core Features

- Captcha verification with secure answer hashing and attempt controls
- Auto-role flow for unverified and verified members
- Welcome and goodbye system with configurable templates
- Ticket system with private channels, claims, and transcripts
- Verification/welcome/rules panels for guided onboarding
- Reaction role tooling

## Security Posture

- No secrets committed to the repo (`.env` and secret files are ignored)
- Constant-time verification checks to reduce timing side channels
- Prepared SQL statements through repository layer
- Clear vulnerability reporting process in `SECURITY.md`

## Quick Start

### 1. Prerequisites

- Node.js 20+
- npm
- Discord bot application and token

### 2. Install and configure

```bash
npm install
cp .env.example .env
```

Set required values in `.env`:

```env
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
```

### 3. Build and deploy commands

```bash
npm run build
npm run deploy-commands
```

### 4. Run

```bash
npm start
```

## Main Commands

- `/setup verification|welcome|goodbye|autorole|tickets|logging|view`
- `/verify`
- `/ticket create|close|add|remove`
- `/ticketpanel send`
- `/panel rules|verify|welcome`
- `/reactionrole post|list|remove`
- `/ping`, `/help`, `/serverinfo`

## Project Structure

```text
src/
  commands/
  events/
  modules/
  database/
  handlers/
  config/
  utils/
```

## Documentation

- `QUICKSTART.md` - setup walkthrough
- `CONTRIBUTING.md` - contribution workflow
- `SECURITY.md` - vulnerability reporting and hardening guidance
- `CODE_OF_CONDUCT.md` - community standards
- `ROADMAP.md` - planned milestones
- `CHANGELOG.md` - release history

## Contributing

Contributions are welcome. Read `CONTRIBUTING.md` before opening a PR.

## License

MIT - see `LICENSE`.
