# SlopeGuardian - Discord Bot

## Overview

SlopeGuardian is a production-ready, multi-guild Discord bot providing:
- **Captcha Verification** - Image/math captcha with secure hashing
- **Welcome System** - Messages, images, auto-role
- **Ticket System** - Support tickets with transcripts
- **Modular Architecture** - Extensible plugin system (planned)

## Tech Stack

| Component | Technology |
|-----------|------------|
| Runtime | Node.js 20+ |
| Language | TypeScript (strict mode, ESM) |
| Discord | discord.js v14 |
| Database | SQLite + better-sqlite3 (WAL mode) |
| Images | @napi-rs/canvas |
| Logging | Pino + pino-pretty |
| Scheduling | node-cron |
| Web (planned) | Express.js |

## Quick Start

```bash
# Install dependencies
npm install

# Configure
cp .env.example .env
# Edit .env with DISCORD_TOKEN and DISCORD_CLIENT_ID

# Build
npm run build

# Deploy commands to Discord
npm run deploy-commands

# Start
npm start
```

## Project Structure

```
src/
├── commands/           # Slash commands
│   ├── admin/          # Admin commands (setup, etc.)
│   ├── tickets/        # Ticket commands
│   ├── verification/   # Verification commands
│   └── utility/        # Utility commands (ping, help)
├── events/             # Discord event handlers
├── modules/            # Core feature modules
│   ├── verification/   # Captcha & verification flow
│   ├── welcome/        # Welcome, goodbye, auto-role
│   └── tickets/        # Ticket management
├── database/           # SQLite with repositories
├── handlers/           # Command & event loaders
├── utils/              # Utilities (crypto, logging, permissions)
├── types/              # TypeScript interfaces
├── config/             # Environment configuration
└── web/                # Web dashboard (planned)
```

## Current Feature Status

### ✅ Complete

**Core (Phase 1)**
- TypeScript project with ESM
- SQLite database with WAL mode
- Command and event handler system
- Pino structured logging
- Environment configuration

**Verification (Phase 2)**
- Image captcha with @napi-rs/canvas
- Math captcha alternative
- SHA-256 hashing with salt
- Constant-time comparison (timing attack prevention)
- Session management with expiration
- Configurable attempts and cooldowns
- Role assignment on success

**Welcome (Phase 3)**
- Welcome messages with template variables
- Welcome images with user avatar
- Goodbye messages
- Auto-role with configurable delay
- Member join/leave logging

**Tickets (Phase 4)**
- Button-based ticket panels
- Private channel creation
- Ticket claiming system
- Add/remove users
- Transcript generation
- Auto-delete after close

**Panels (Phase 5)**
- `/panel rules` - Post customizable rules embed
- `/panel verify` - Post verification button with DM flow
- `/panel welcome` - Post welcome info panel
- Database tracking for verification panels
- Button handler integrated with verification system

### ⬜ Planned

**Reaction Roles**
- React to emoji to get roles
- Database tracking
- Add/remove handlers

**Plugin System**
- Plugin loader
- Lifecycle hooks
- Command/event registration

**Web Dashboard**
- Express server
- Discord OAuth
- Guild configuration API
- Statistics

## Database Schema

**Tables:**
- `guild_configs` - Per-server settings
- `verification_sessions` - Active verification attempts
- `verification_panels` - Verification panel messages
- `tickets` - Ticket records
- `ticket_messages` - Transcript messages
- `ticket_panels` - Ticket panel messages
- `guild_counters` - Sequential counters (ticket numbers)

## Commands

**Admin:**
- `/setup verification|welcome|goodbye|autorole|tickets|logging|view`
- `/ticketpanel send`
- `/panel rules|verify|welcome`

**User:**
- `/ping` - Latency check
- `/help` - Command list
- `/serverinfo` - Server info
- `/verify` - Manual verification
- `/ticket create|close|add|remove`

## Environment Variables

```env
# Required
DISCORD_TOKEN=xxx
DISCORD_CLIENT_ID=xxx

# Optional
DATABASE_PATH=./data/slopeguardian.db
WEB_ENABLED=true
WEB_PORT=3000
LOG_LEVEL=info
LOG_FILE=./logs/slopeguardian.log
PLUGINS_ENABLED=true
NODE_ENV=production
```

## Development Notes

**discord.js v14 Patterns:**
- Use `ChatInputCommandInteraction` for slash commands
- Use `PermissionFlagsBits` for permissions
- Use `ButtonStyle` enum for button styles
- Use `ChannelType` enum for channel types

**Security:**
- Captcha answers stored as salted SHA-256 hashes
- Constant-time comparison for verification
- Permission checks before admin actions
- No eval() or dynamic code execution

**Database:**
- Prepared statements (SQL injection prevention)
- WAL mode for concurrency
- Repository pattern for data access

## Files Reference

| Purpose | Location |
|---------|----------|
| Entry point | `src/index.ts` |
| Client setup | `src/client.ts` |
| Types | `src/types/index.ts` |
| Config | `src/config/index.ts` |
| Database | `src/database/index.ts` |
| Commands | `src/commands/` |
| Events | `src/events/` |
| Modules | `src/modules/` |

## Todo

See `TODO.md` for complete task list with priorities.

## Related Docs

- `README.md` - User documentation
- `TODO.md` - Development task list
- `QUICKSTART.md` - Setup guide
- `PHASE3_GUIDE.md` - Welcome system guide
- `PHASE4_GUIDE.md` - Ticket system guide
