<div align="center">

# MadGuardian

**Free, self-hosted Discord verification bot with captcha, tickets, and onboarding tools.**

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/node-20%2B-green.svg)](https://nodejs.org)
[![discord.js v14](https://img.shields.io/badge/discord.js-v14-5865F2.svg)](https://discord.js.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg)](https://www.typescriptlang.org)
[![GitHub Stars](https://img.shields.io/github/stars/maddefientist/opensourcediscordbot?style=flat)](https://github.com/maddefientist/opensourcediscordbot/stargazers)
[![GitHub Issues](https://img.shields.io/github/issues/maddefientist/opensourcediscordbot)](https://github.com/maddefientist/opensourcediscordbot/issues)

</div>

---

## Why MadGuardian?

- **No paid lock-in** - fully open-source, self-hosted, yours to customize
- **Captcha-first verification** - image and math captchas with secure answer hashing
- **Multi-guild architecture** - one bot instance serves all your servers with per-guild config
- **Production-tested** - SQLite with WAL mode, structured logging, graceful shutdown

## Features

| Feature | Description |
|---------|-------------|
| Captcha Verification | Image + math captcha, SHA-256 hashed answers, attempt limits, cooldowns |
| Welcome System | Templated messages, canvas-generated welcome images, DM greetings, goodbye messages |
| Ticket System | Button panels, private channels, claiming, transcripts, per-user limits |
| Onboarding Panels | `/panel rules`, `/panel verify`, `/panel welcome` for guided server entry |
| Reaction Roles | Emoji-to-role assignment with add/remove handlers |
| Auto-Role | Assign roles on join with configurable delay |
| Audit Logging | Member joins/leaves, ticket activity, verification events |

## Quick Start

### Prerequisites

- Node.js 20+
- A [Discord bot application](https://discord.com/developers/applications) with **Server Members Intent** enabled

### Setup

```bash
git clone https://github.com/maddefientist/opensourcediscordbot.git
cd opensourcediscordbot
npm install
cp .env.example .env
```

Add your bot token and client ID to `.env`:

```env
DISCORD_TOKEN=your_bot_token
DISCORD_CLIENT_ID=your_client_id
```

### Build & Run

```bash
npm run build
npm run deploy-commands
npm start
```

### Docker

```bash
cp .env.example .env
# edit .env with your credentials
docker compose -f docker/docker-compose.yml up -d
```

## Commands

### Admin

| Command | Description |
|---------|-------------|
| `/setup verification` | Configure captcha verification |
| `/setup welcome` | Configure welcome messages and images |
| `/setup goodbye` | Configure goodbye messages |
| `/setup autorole` | Configure auto-role assignment |
| `/setup tickets` | Configure ticket system |
| `/setup logging` | Configure audit logging |
| `/setup view` | View all current settings |
| `/panel rules\|verify\|welcome` | Post onboarding panels |
| `/ticketpanel send` | Post ticket creation panel |
| `/reactionrole post\|list\|remove` | Manage reaction roles |

### User

| Command | Description |
|---------|-------------|
| `/verify` | Start captcha verification |
| `/ticket create\|close\|add\|remove` | Manage support tickets |
| `/ping` | Check bot latency |
| `/help` | Show available commands |
| `/serverinfo` | Show server information |

## Architecture

```
src/
├── commands/
│   ├── admin/          # setup, panel, reactionrole
│   ├── tickets/        # ticket, ticketpanel
│   ├── verification/   # verify
│   └── utility/        # ping, help, serverinfo
├── events/             # Discord gateway event handlers
├── modules/
│   ├── verification/   # captcha generation, verification flow
│   ├── welcome/        # welcome/goodbye/autorole logic
│   └── tickets/        # ticket management
├── database/           # SQLite + repository layer
├── handlers/           # command & event loaders
├── config/             # environment config
├── utils/              # logger, crypto, permissions
└── types/              # TypeScript interfaces
```

## Tech Stack

| Component | Technology |
|-----------|------------|
| Runtime | Node.js 20+ |
| Language | TypeScript (strict, ESM) |
| Discord | discord.js v14 |
| Database | SQLite + better-sqlite3 (WAL) |
| Images | @napi-rs/canvas |
| Logging | Pino |
| Web (planned) | Express |

## Documentation

- [`QUICKSTART.md`](QUICKSTART.md) - step-by-step setup
- [`CONTRIBUTING.md`](CONTRIBUTING.md) - contribution guidelines
- [`SECURITY.md`](SECURITY.md) - vulnerability reporting
- [`ROADMAP.md`](ROADMAP.md) - planned features
- [`CHANGELOG.md`](CHANGELOG.md) - release history

## Contributing

Contributions welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a PR.

## License

[MIT](LICENSE)
