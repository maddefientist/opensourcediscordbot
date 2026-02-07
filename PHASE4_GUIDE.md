# Phase 4: Ticket System - Usage Guide

## Overview

Phase 4 adds a complete support ticket system with panels, claiming, transcripts, and full management capabilities.

## Features

### 1. **Ticket Panels**
- Beautiful embed with button
- Users click to create tickets
- Customizable title, description, button text/emoji

### 2. **Private Ticket Channels**
- Auto-created in specified category
- Only visible to:
  - Ticket creator
  - Support roles
  - Bot
- Sequential numbering (ticket-0001, ticket-0002, etc.)

### 3. **Ticket Claiming**
- Support staff can claim tickets
- Shows who's handling each ticket
- Can unclaim to release

### 4. **Ticket Management**
- Close tickets (owner or support)
- Add users to tickets
- Remove users from tickets
- Set max open tickets per user

### 5. **Transcripts**
- Full conversation history
- Includes attachments
- Saved as .txt files
- Posted to log channel

### 6. **Logging**
- Log ticket creation
- Log ticket closure
- Include transcripts
- Track all ticket activity

## Setup Commands

### 1. Configure Ticket System

```bash
/setup tickets enabled:True category:📁Support log_channel:#ticket-logs support_role1:@Support max_open:3 transcripts:True
```

**Required:**
- `enabled` - Enable/disable tickets

**Optional:**
- `category` - Category for ticket channels
- `log_channel` - Channel for ticket logs
- `support_role1` - First support role
- `support_role2` - Second support role (optional)
- `max_open` - Max open tickets per user (1-10, default 3)
- `transcripts` - Generate transcripts on close (default true)

### 2. Create Ticket Panel

```bash
/ticketpanel send channel:#support title:Need Help? description:Click below to open a ticket! button_label:Open Ticket button_emoji:🎫
```

**Optional:**
- `channel` - Where to send panel (default: current channel)
- `title` - Panel title (default: "Support Tickets")
- `description` - Panel description
- `button_label` - Button text (default: "Create Ticket")
- `button_emoji` - Button emoji (default: 🎫)

### 3. User Commands

```bash
# Create ticket with command
/ticket create subject:Login Issue

# Close current ticket
/ticket close

# Add user to ticket (support only)
/ticket add user:@Username

# Remove user from ticket (support only)
/ticket remove user:@Username
```

## Complete Setup Example

```bash
# Step 1: Create channels and roles
# - Create category "📁 Support Tickets"
# - Create channel "#ticket-logs" (private, admin only)
# - Create role "@Support Team"

# Step 2: Configure tickets
/setup tickets enabled:True category:📁Support log_channel:#ticket-logs support_role1:@Support Team max_open:3 transcripts:True

# Step 3: Create ticket panel in #support channel
/ticketpanel send channel:#support

# Step 4: Test by clicking "Create Ticket"

# Done! Users can now create tickets.
```

## Workflow

### User Creates Ticket

1. User clicks "Create Ticket" button on panel
2. OR uses `/ticket create subject:My Issue`
3. Bot creates private channel `ticket-0001`
4. Bot sets permissions:
   - User can see/send messages
   - Support roles can see/send
   - @everyone cannot see
5. Bot sends initial message with:
   - Ticket number
   - Creator info
   - Subject (if provided)
   - Claim and Close buttons

### Support Claims Ticket

1. Support staff clicks "Claim" button
2. Bot updates ticket to show claimer
3. Button changes to "Unclaim"
4. Other support can see who's handling it

### Support Helps User

1. Support and user chat in ticket channel
2. Can add more users with `/ticket add`
3. Can remove users with `/ticket remove`
4. All messages tracked for transcript

### Ticket Closes

1. User or support clicks "Close Ticket"
2. OR uses `/ticket close`
3. Bot generates transcript if enabled
4. Bot logs to log channel with transcript file
5. Bot posts "Closing in 5 seconds" message
6. Channel is deleted

## Examples

### Basic Support Ticket

```bash
# Setup
/setup tickets enabled:True category:Support support_role1:@Support

# Create panel
/ticketpanel send

# User clicks button → ticket-0001 created
# Support helps user
# Support closes: /ticket close
```

### Multi-Department Tickets

```bash
# Setup with multiple support roles
/setup tickets enabled:True category:Support support_role1:@Tech Support support_role2:@Billing

# Both roles can see and claim tickets
# Add specific staff to tickets as needed
/ticket add user:@SpecificSupport
```

### Limited Tickets (Anti-Spam)

```bash
# Limit to 2 open tickets per user
/setup tickets enabled:True max_open:2

# Users can't create more than 2 at once
# Prevents spam ticket creation
```

### Ticket Transcript Example

```
Ticket #1 Transcript
Created: 2026-01-29T08:00:00.000Z
Closed: 2026-01-29T08:15:00.000Z
User: 123456789012345678
Subject: Login Issue

==================================================

[2026-01-29T08:00:01.000Z] User#1234: I can't log in to my account
[2026-01-29T08:00:30.000Z] Support#5678: Hi! Let me help you with that.
[2026-01-29T08:01:00.000Z] Support#5678: Can you try resetting your password?
[2026-01-29T08:05:00.000Z] User#1234: That worked! Thanks!
  📎 https://cdn.discordapp.com/attachments/.../screenshot.png
[2026-01-29T08:05:30.000Z] Support#5678: Great! Closing ticket.
```

## Custom Panels

### Different Panel Styles

**Tech Support:**
```bash
/ticketpanel send title:💻 Technical Support description:Having technical issues? Our team is here to help! button_label:Get Tech Help button_emoji:🔧
```

**Billing:**
```bash
/ticketpanel send title:💳 Billing Support description:Questions about payments or subscriptions? button_label:Billing Help button_emoji:💰
```

**General:**
```bash
/ticketpanel send title:❓ General Help description:Need help with anything? Click below! button_label:Ask a Question button_emoji:❓
```

## Permissions Setup

### Required Bot Permissions

- ✅ Manage Channels (create/delete ticket channels)
- ✅ Manage Roles (set channel permissions)
- ✅ Send Messages
- ✅ Embed Links
- ✅ Attach Files (transcripts)
- ✅ Read Message History (transcripts)

### Role Hierarchy

```
1. Server Owner
2. Admin Roles
3. Bot Role ← Must be here
4. Support Roles
5. Member Roles
```

**Important:** Bot role must be higher than support roles to set permissions.

## Advanced Features

### Auto-Assignment

```bash
# Support role sees all tickets immediately
# Can set up notification bot to ping on ticket create
```

### Multiple Support Tiers

```bash
# Tier 1: Basic support
/setup tickets support_role1:@Support T1

# Tier 2: Advanced support (add manually)
/ticket add user:@SeniorSupport
```

### Ticket Categories

```bash
# Create multiple categories
📁 Tech Support
📁 Billing
📁 General Help

# Set different categories per panel
/ticketpanel send title:Tech category:📁Tech Support
```

## Troubleshooting

### "Failed to create ticket"

- Check bot has "Manage Channels" permission
- Verify category exists and bot can access it
- Ensure bot role is high enough in hierarchy
- Check server isn't at channel limit (500)

### Users can't see ticket

- Check permissions are set correctly
- Verify user didn't leave server
- Check bot has "Manage Permissions" permission
- Try `/ticket add user:@User` manually

### Transcripts not generating

- Check transcripts are enabled: `/setup view`
- Verify log channel exists
- Check bot has "Attach Files" permission in log channel
- Look at logs: `tail -f ./logs/slopeguardian.log`

### Can't claim ticket

- Check user has support role
- Verify ticket isn't already claimed
- Check ticket is still open (not closed)

### Max open tickets not working

- Check limit in `/setup view`
- User must close existing tickets first
- Counts only open tickets, not closed

## Best Practices

### Channel Organization

```
📁 Support Tickets (category)
├── ticket-0001
├── ticket-0002
└── ticket-0003

#support (panel here)
#ticket-logs (private logs)
```

### Support Role Setup

- Create dedicated @Support role
- Give "Manage Messages" in ticket category
- Don't give "Administrator" (security)
- Can have multiple support roles

### Response Times

- Use Discord notifications
- Pin ticket panel message
- Regular check of open tickets
- Set up status bot for availability

### Transcript Storage

- Transcripts stored in database
- .txt files sent to log channel
- Can download for records
- Consider periodic backup

## Integration with Other Phases

### With Verification (Phase 2)

```bash
# Only verified members can create tickets
# Set permissions on ticket panel channel
# Require @Verified role to see #support
```

### With Welcome (Phase 3)

```bash
# Direct new members to support
/setup welcome message:Welcome {user}! Need help? Check #support!
```

### With Logging

```bash
# All ticket activity in one place
/setup logging channel:#admin-logs tickets:True
```

## Statistics

Track common questions in transcripts to:
- Create FAQ
- Improve docs
- Train support staff
- Identify issues

## Coming in Phase 5

- Web dashboard for ticket management
- Ticket priority system
- Auto-responses
- Ticket templates
- Statistics dashboard
- Tag system

## Support

Check ticket status:
```bash
/setup view
```

View open tickets:
```
Look at ticket category channels
```

Check logs:
```bash
tail -f ./logs/slopeguardian.log
```

Test ticket creation:
```bash
/ticket create subject:Test Ticket
```
