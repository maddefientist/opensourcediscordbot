# SlopeGuardian - Development Todo List

## Project Overview

**SlopeGuardian** is a production-ready, multi-guild Discord bot built with:
- **Runtime**: Node.js 20+ with TypeScript (strict mode, ESM)
- **Discord Library**: discord.js v14
- **Database**: SQLite with better-sqlite3 (WAL mode)
- **Image Generation**: @napi-rs/canvas
- **Logging**: Pino with pino-pretty

## Current Status

### ✅ Completed Phases

| Phase | Features |
|-------|----------|
| **Phase 1: Core** | TypeScript setup, SQLite database, command/event handlers, Pino logging, environment config |
| **Phase 2: Verification** | Image captcha generation, math captcha, secure hashing (SHA-256 + salt), session management, role assignment, DM flow |
| **Phase 3: Welcome** | Welcome messages with templates, welcome images with canvas, goodbye messages, auto-role with delay, member logging |
| **Phase 4: Tickets** | Ticket panels, private channel creation, claiming/unclaiming, add/remove users, transcripts, ticket logging |

### 🔧 Current Commands

**Admin:**
- `/setup verification` - Configure verification system
- `/setup welcome` - Configure welcome messages
- `/setup goodbye` - Configure goodbye messages
- `/setup autorole` - Configure auto-role
- `/setup tickets` - Configure ticket system
- `/setup logging` - Configure audit logging
- `/setup view` - View all settings
- `/ticketpanel send` - Send ticket creation panel

**User:**
- `/ping` - Check latency
- `/help` - Show commands
- `/serverinfo` - Server information
- `/verify` - Manual verification trigger
- `/ticket create` - Create support ticket
- `/ticket close` - Close ticket
- `/ticket add` - Add user to ticket
- `/ticket remove` - Remove user from ticket

---

## 📋 Remaining Tasks

### Priority 1: Bot-Posted Panels (Immediate Need)

**Goal**: Bot posts persistent messages in channels (rules, verification button)

| ID | Task | File | Status |
|----|------|------|--------|
| 1.1 | Create `/panel` command with subcommands | `src/commands/admin/panel.ts` | ✅ DONE |
| 1.2 | Subcommand: `/panel rules` - Post rules embed | Same file | ✅ DONE |
| 1.3 | Subcommand: `/panel verify` - Post verify button | Same file | ✅ DONE |
| 1.4 | Subcommand: `/panel welcome` - Post welcome info | Same file | ✅ DONE |
| 1.5 | Store panel messages in database for tracking | `src/database/repositories/panels.ts` | ✅ DONE |
| 1.6 | Handle verify button in interactionCreate | Update `src/events/interactionCreate.ts` | ✅ DONE |

**Implementation Notes:**
- Reference `/ticketpanel` implementation pattern
- Verify button should trigger same flow as `/verify` command
- Allow customizable embed content via command options

---

### Priority 2: Reaction Roles System

**Goal**: Users react to emoji to receive roles (for rules acceptance flow)

| ID | Task | File | Status |
|----|------|------|--------|
| 2.1 | Add `reaction_roles` table to database | `src/database/index.ts` | ✅ DONE |
| 2.2 | Create reaction roles repository | `src/database/repositories/reactionroles.ts` | ✅ DONE |
| 2.3 | Create `/reactionrole` command | `src/commands/admin/reactionrole.ts` | ✅ DONE |
| 2.4 | Subcommand: `/reactionrole post` - Bot posts message with reaction | Same file | ✅ DONE |
| 2.5 | Subcommand: `/reactionrole remove <id>` | Same file | ✅ DONE |
| 2.6 | Subcommand: `/reactionrole list` | Same file | ✅ DONE |
| 2.7 | Add `messageReactionAdd` event handler | `src/events/messageReactionAdd.ts` | ✅ DONE |
| 2.8 | Add `messageReactionRemove` event handler | `src/events/messageReactionRemove.ts` | ✅ DONE |
| 2.9 | Update client partials for reactions | `src/client.ts` | ✅ DONE |

**Database Schema:**
```sql
CREATE TABLE reaction_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  emoji TEXT NOT NULL,
  role_id TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(message_id, emoji)
);
```

---

### Priority 3: Missing Admin Commands

**Goal**: Complete admin command set from original spec

| ID | Task | File | Status |
|----|------|------|--------|
| 3.1 | Create `/config` command for quick settings | `src/commands/admin/config.ts` | ⬜ TODO |
| 3.2 | Create `/resetuser <user>` command | `src/commands/admin/resetuser.ts` | ⬜ TODO |

**`/config` Examples:**
- `/config prefix !` - Change prefix (for future text commands)
- `/config language en` - Change language
- `/config timezone UTC` - Change timezone

**`/resetuser` Function:**
- Clear user's verification session
- Remove cooldowns
- Allow re-verification

---

### Priority 4: Logging Module Enhancement

**Goal**: Complete audit logging for all events

| ID | Task | File | Status |
|----|------|------|--------|
| 4.1 | Create centralized logging module | `src/modules/logging/index.ts` | ⬜ TODO |
| 4.2 | Log message edits/deletes (if enabled) | Same module | ⬜ TODO |
| 4.3 | Log moderation actions | Same module | ⬜ TODO |
| 4.4 | Log role changes | Same module | ⬜ TODO |
| 4.5 | Add log toggle for each event type in setup | Update setup.ts | ⬜ TODO |

---

### Priority 5: Plugin System

**Goal**: Allow custom plugins to extend bot functionality

| ID | Task | File | Status |
|----|------|------|--------|
| 5.1 | Create plugin loader | `src/modules/plugins/index.ts` | ⬜ TODO |
| 5.2 | Define plugin interface/types | `src/types/index.ts` | ✅ DONE |
| 5.3 | Plugin lifecycle hooks (onLoad, onUnload) | Plugin loader | ⬜ TODO |
| 5.4 | Plugin command registration | Plugin loader | ⬜ TODO |
| 5.5 | Plugin event registration | Plugin loader | ⬜ TODO |
| 5.6 | Create example plugin | `plugins/example/index.ts` | ⬜ TODO |
| 5.7 | Document plugin development | `docs/PLUGINS.md` | ⬜ TODO |

**Plugin Structure:**
```typescript
interface Plugin {
  name: string;
  version: string;
  description: string;
  author: string;
  onLoad?(client: BotClient): Promise<void>;
  onUnload?(client: BotClient): Promise<void>;
  commands?: Command[];
  events?: PluginEvent[];
}
```

---

### Priority 6: Web Dashboard

**Goal**: Simple web interface for bot configuration

| ID | Task | File | Status |
|----|------|------|--------|
| 6.1 | Setup Express server | `src/web/index.ts` | ⬜ TODO |
| 6.2 | Create health check endpoint | `src/web/routes/health.ts` | ⬜ TODO |
| 6.3 | Discord OAuth2 authentication | `src/web/routes/auth.ts` | ⬜ TODO |
| 6.4 | Session management | `src/web/middleware/session.ts` | ⬜ TODO |
| 6.5 | API: List guilds | `src/web/routes/api.ts` | ⬜ TODO |
| 6.6 | API: Get/Update guild config | Same file | ⬜ TODO |
| 6.7 | API: List tickets | Same file | ⬜ TODO |
| 6.8 | API: Bot statistics | Same file | ⬜ TODO |
| 6.9 | Simple dashboard UI | `src/web/public/` | ⬜ TODO |

**Endpoints:**
```
GET  /health              - Health check
GET  /auth/discord        - Start OAuth
GET  /auth/callback       - OAuth callback
GET  /api/guilds          - List bot's guilds
GET  /api/guilds/:id      - Get guild config
PATCH /api/guilds/:id     - Update guild config
GET  /api/guilds/:id/tickets - List tickets
GET  /api/stats           - Bot statistics
```

---

### Priority 7: Production Hardening

**Goal**: Prepare for production deployment

| ID | Task | File | Status |
|----|------|------|--------|
| 7.1 | Document minimum required permissions | `docs/PERMISSIONS.md` | ⬜ TODO |
| 7.2 | Add graceful shutdown handling | `src/index.ts` | ✅ DONE |
| 7.3 | Add reconnection logic | `src/client.ts` | ⬜ TODO |
| 7.4 | Add rate limiting for commands | `src/handlers/commands.ts` | ⬜ TODO |
| 7.5 | Add cooldowns per user | Same file | ⬜ TODO |
| 7.6 | Error recovery for database | `src/database/index.ts` | ⬜ TODO |
| 7.7 | Update Dockerfile for production | `docker/Dockerfile` | ✅ DONE |
| 7.8 | Create docker-compose.prod.yml | `docker/docker-compose.prod.yml` | ⬜ TODO |
| 7.9 | Add environment validation | `src/config/index.ts` | ✅ DONE |
| 7.10 | Create systemd service file | `deploy/slopeguardian.service` | ⬜ TODO |

---

### Priority 8: Documentation

**Goal**: Complete project documentation

| ID | Task | File | Status |
|----|------|------|--------|
| 8.1 | Update README with all features | `README.md` | ⬜ TODO |
| 8.2 | Create deployment guide | `docs/DEPLOYMENT.md` | ⬜ TODO |
| 8.3 | Create permissions reference | `docs/PERMISSIONS.md` | ⬜ TODO |
| 8.4 | Create command reference | `docs/COMMANDS.md` | ⬜ TODO |
| 8.5 | Create plugin development guide | `docs/PLUGINS.md` | ⬜ TODO |
| 8.6 | Add inline code comments | Various files | ⬜ TODO |

---

## Implementation Order (Recommended)

```
Priority 1: Panels        → Completes immediate user need
    ↓
Priority 2: Reaction Roles → Completes verification flow
    ↓
Priority 3: Admin Commands → Quality of life
    ↓
Priority 4: Logging        → Audit trail
    ↓
Priority 5: Plugins        → Extensibility
    ↓
Priority 6: Dashboard      → Remote management
    ↓
Priority 7: Hardening      → Production ready
    ↓
Priority 8: Documentation  → Maintainability
```

---

## File Structure Reference

```
/root/discordcaptchabot/
├── src/
│   ├── index.ts                    # Entry point
│   ├── client.ts                   # Discord client setup
│   ├── deploy-commands.ts          # Command deployment
│   ├── config/
│   │   └── index.ts                # Environment config
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces
│   ├── handlers/
│   │   ├── commands.ts             # Command loader
│   │   └── events.ts               # Event loader
│   ├── commands/
│   │   ├── admin/
│   │   │   ├── setup.ts            # /setup command
│   │   │   ├── panel.ts            # ⬜ TODO: /panel command
│   │   │   ├── reactionrole.ts     # ⬜ TODO: /reactionrole
│   │   │   ├── config.ts           # ⬜ TODO: /config
│   │   │   └── resetuser.ts        # ⬜ TODO: /resetuser
│   │   ├── tickets/
│   │   │   ├── ticket.ts           # /ticket command
│   │   │   └── ticketpanel.ts      # /ticketpanel command
│   │   ├── verification/
│   │   │   └── verify.ts           # /verify command
│   │   └── utility/
│   │       ├── ping.ts             # /ping
│   │       ├── help.ts             # /help
│   │       └── serverinfo.ts       # /serverinfo
│   ├── events/
│   │   ├── ready.ts                # Bot ready
│   │   ├── interactionCreate.ts    # Commands/buttons/modals
│   │   ├── guildMemberAdd.ts       # Member join
│   │   ├── guildMemberRemove.ts    # Member leave
│   │   ├── guildCreate.ts          # Bot joins server
│   │   ├── guildDelete.ts          # Bot leaves server
│   │   ├── messageReactionAdd.ts   # ⬜ TODO: Reaction roles
│   │   └── messageReactionRemove.ts # ⬜ TODO: Reaction roles
│   ├── modules/
│   │   ├── verification/
│   │   │   ├── captcha.ts          # Captcha generation
│   │   │   └── manager.ts          # Verification flow
│   │   ├── welcome/
│   │   │   └── index.ts            # Welcome/goodbye/autorole
│   │   ├── tickets/
│   │   │   └── index.ts            # Ticket management
│   │   ├── logging/
│   │   │   └── index.ts            # ⬜ TODO: Centralized logging
│   │   └── plugins/
│   │       └── index.ts            # ⬜ TODO: Plugin loader
│   ├── database/
│   │   ├── index.ts                # SQLite setup + migrations
│   │   └── repositories/
│   │       ├── guild.ts            # Guild config CRUD
│   │       ├── verification.ts     # Verification sessions
│   │       ├── tickets.ts          # Tickets CRUD
│   │       ├── panels.ts           # ⬜ TODO: Panel tracking
│   │       └── reactionroles.ts    # ⬜ TODO: Reaction roles
│   ├── utils/
│   │   ├── logger.ts               # Pino logger
│   │   ├── crypto.ts               # Hashing utilities
│   │   └── permissions.ts          # Permission checks
│   └── web/
│       ├── index.ts                # ⬜ TODO: Express setup
│       ├── routes/
│       │   ├── api.ts              # ⬜ TODO: API routes
│       │   ├── auth.ts             # ⬜ TODO: OAuth
│       │   └── health.ts           # ⬜ TODO: Health check
│       └── public/                 # ⬜ TODO: Dashboard UI
├── plugins/                        # User plugins directory
├── docker/
│   ├── Dockerfile                  # ✅ Created
│   └── docker-compose.yml          # ✅ Created
├── data/                           # SQLite database
├── logs/                           # Application logs
├── .env                            # Environment variables
├── package.json                    # Dependencies
├── tsconfig.json                   # TypeScript config
├── PROJECT.md                      # Project documentation
├── README.md                       # User documentation
└── TODO.md                         # This file
```

---

## Quick Reference

### Build & Run
```bash
npm run build          # Compile TypeScript
npm run deploy-commands # Register commands with Discord
npm start              # Start bot
npm run dev            # Build + Start
```

### Database Location
```
./data/slopeguardian.db
```

### Logs Location
```
./logs/slopeguardian.log
```

### Environment Variables
```env
DISCORD_TOKEN=xxx        # Required
DISCORD_CLIENT_ID=xxx    # Required
DATABASE_PATH=./data/slopeguardian.db
WEB_ENABLED=true
WEB_PORT=3000
LOG_LEVEL=info
```

---

## Notes for Developers

1. **discord.js v14 patterns**: Use `ChatInputCommandInteraction`, `PermissionFlagsBits`, `ButtonStyle` enum
2. **ESM imports**: All imports use `.js` extension for compiled JS
3. **Database**: SQLite with better-sqlite3, uses prepared statements
4. **Error handling**: All commands wrapped in try/catch, user-friendly messages
5. **Logging**: Structured logging with Pino, log to file and console
6. **Security**: Captcha answers hashed with salt, constant-time comparison

---

## Session Handoff

**Last Working State:**
- Bot running on user's server
- Commands responding (/ping works)
- Admin has configured verification, welcome, tickets
- User wants bot to post rules/verify panels (Priority 1)

**Next Immediate Task:**
- Build `/panel` command (Priority 1.1-1.6)
- Test complete user verification flow
- Then proceed to reaction roles (Priority 2)

**To resume:**
```bash
cd /root/discordcaptchabot
npm start
```
