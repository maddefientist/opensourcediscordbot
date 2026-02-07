# Quick Start

## 1. Create a Discord Bot Application

1. Go to the Discord Developer Portal.
2. Create a new application and add a bot user.
3. Enable intents:
   - Server Members Intent
   - Message Content Intent (if your moderation rules require it)

## 2. Invite the Bot

Use OAuth2 URL Generator with:

- Scopes: `bot`, `applications.commands`
- Typical permissions:
  - Manage Roles
  - Send Messages
  - Embed Links
  - Attach Files
  - Read Message History
  - Use Slash Commands

## 3. Configure Environment

```bash
cp .env.example .env
```

Set at minimum:

```env
DISCORD_TOKEN=your_bot_token_here
DISCORD_CLIENT_ID=your_client_id_here
```

## 4. Install, Build, Deploy, Run

```bash
npm install
npm run build
npm run deploy-commands
npm start
```

## 5. Initial Server Setup

Recommended order:

1. Create `Verified` and `Unverified` roles.
2. Run `/setup verification ...` with your verification channel and roles.
3. Run `/panel verify ...` to publish verification entry panel.
4. Run `/setup view` to confirm configuration.

## 6. Sanity Checks

- `/ping` responds
- New user receives verification prompt
- Successful captcha grants verified role
- Ticket creation works via `/ticket create`
