# Phase 3: Welcome System - Usage Guide

## Overview

Phase 3 adds a complete welcome/goodbye system with image generation, template variables, and auto-role assignment.

## Features

### 1. Welcome Messages

Send customizable welcome messages when members join.

**Template Variables:**
- `{user}` - Mention the user (@username)
- `{username}` - User's username
- `{tag}` - User's full tag (username#0000)
- `{server}` - Server name
- `{membercount}` - Current member count
- `{mention}` - Same as {user}

### 2. Welcome Images

Automatically generate beautiful welcome images with:
- User's avatar in a circle
- Gradient purple background
- Welcome text with username
- Member count (e.g., "Member #123")
- Server name

### 3. DM Welcome

Optionally send welcome messages directly to new members via DM.

### 4. Goodbye Messages

Send messages when members leave the server.

### 5. Auto-Role

Automatically assign roles to new members with optional delay.

### 6. Logging

Log member joins and leaves to audit channel with detailed embeds.

## Setup Commands

### Configure Welcome Messages

```
/setup welcome enabled:True channel:#welcome message:Welcome {user} to {server}! You're member #{membercount}! image:True
```

**Options:**
- `enabled` (required) - Enable or disable welcome messages
- `channel` - Channel to send welcome messages
- `message` - Custom welcome message (use template variables)
- `image` - Generate welcome image with user avatar
- `dm_enabled` - Send welcome message via DM
- `dm_message` - Custom DM message

**Example Messages:**
```
Welcome {user} to **{server}**! 🎉
Hey {username}, welcome to the server!
{user} just joined! We now have {membercount} members!
```

### Configure Goodbye Messages

```
/setup goodbye enabled:True channel:#goodbye message:{username} has left the server. Goodbye!
```

**Options:**
- `enabled` (required) - Enable or disable goodbye messages
- `channel` - Channel to send goodbye messages
- `message` - Custom goodbye message (use template variables)

**Example Messages:**
```
Goodbye {username}! 👋
{username} has left {server}.
We're down to {membercount} members.
```

### Configure Auto-Role

```
/setup autorole enabled:True role1:@Member role2:@Verified delay:5
```

**Options:**
- `enabled` (required) - Enable or disable auto-role
- `role1` - First role to assign
- `role2` - Second role (optional)
- `role3` - Third role (optional)
- `delay` - Delay in seconds before assigning roles (0-3600)

**Use Cases:**
- Give everyone a "Member" role immediately
- Give a "New" role that you remove after orientation
- Assign multiple roles at once
- Delay role assignment to prevent raid bots

### View All Settings

```
/setup view
```

Shows complete configuration including:
- Verification settings
- Welcome settings
- Goodbye settings
- Auto-role settings
- Logging settings

## Examples

### Basic Welcome Setup

```bash
# 1. Create channels
# Create #welcome and #goodbye channels

# 2. Configure welcome (text only)
/setup welcome enabled:True channel:#welcome message:Welcome {user} to {server}! 🎉

# 3. Test by joining with alt account or having someone join
```

### Welcome with Image

```bash
# Configure welcome with image generation
/setup welcome enabled:True channel:#welcome message:Welcome {user}! image:True

# The bot will generate an image with:
# - User's avatar
# - Purple gradient background
# - Welcome text
# - Member count
```

### Welcome with DM

```bash
# Send welcome message in channel AND via DM
/setup welcome enabled:True channel:#welcome message:Welcome to {server}! dm_enabled:True dm_message:Thanks for joining {server}! Check out #rules to get started.
```

### Complete Setup Example

```bash
# 1. Welcome with image
/setup welcome enabled:True channel:#welcome message:Welcome {user} to {server}! You're member #{membercount}! 🎉 image:True

# 2. Goodbye
/setup goodbye enabled:True channel:#goodbye message:{username} has left the server. We'll miss you! 👋

# 3. Auto-role with delay
/setup autorole enabled:True role1:@Member delay:10

# 4. Logging (if not already set up)
/setup logging channel:#bot-logs joins:True leaves:True
```

## Advanced Configurations

### Role Verification Flow

If you're using both verification and welcome:

```bash
# 1. Set up verification first
/setup verification enabled:True verified_role:@Verified unverified_role:@Unverified

# 2. Set up welcome (will trigger after verification or on join)
/setup welcome enabled:True channel:#welcome message:Welcome {user}!

# 3. Auto-role for verified members only
# (Give unverified role immediately, they get @Verified after captcha)
```

### Staged Onboarding

```bash
# 1. Give "New Member" role immediately
/setup autorole enabled:True role1:@New Member

# 2. Welcome them in a special channel
/setup welcome enabled:True channel:#new-members message:{user} just joined! Say hi!

# 3. Manually promote to @Member after orientation
# (Or use a separate bot/plugin for time-based role changes)
```

### Silent Join with Logging Only

```bash
# Disable welcome messages but log joins
/setup welcome enabled:False
/setup logging channel:#admin-logs joins:True leaves:True

# Admins see joins/leaves but members don't get notifications
```

## Testing

### Test Welcome Message

1. Use an alt account or ask someone to join
2. They should see the welcome message in the configured channel
3. If image is enabled, check that avatar appears correctly
4. If DM is enabled, check their DMs

### Test Auto-Role

1. Have someone join
2. Check their roles immediately (if delay is 0)
3. Or wait for the delay period and check again
4. Verify roles were assigned correctly

### Test Goodbye Message

1. Have someone leave the server
2. Check the goodbye channel for the message
3. Verify template variables were replaced correctly

### Test Logging

1. Check log channel after someone joins
2. Should see embed with:
   - User's avatar
   - Username and ID
   - Account creation date
   - New member count

## Troubleshooting

### Welcome message not sending

- Check bot has "Send Messages" permission in welcome channel
- Verify welcome is enabled: `/setup view`
- Check channel is set correctly
- Look in logs: `./logs/slopeguardian.log`

### Welcome image not generating

- Check @napi-rs/canvas is installed correctly
- Verify user's avatar is accessible (not NSFW/blocked)
- Check logs for canvas errors
- Try disabling image: `image:False`

### DM not working

- User must have "Allow direct messages from server members" enabled
- If DM fails, bot will silently continue (no error shown to user)
- Check logs to confirm DM failure

### Auto-role not assigning

- Check bot's role is higher than the roles it's assigning
- Go to Server Settings → Roles
- Drag bot's role above the auto-roles
- Verify bot has "Manage Roles" permission

### Template variables not working

- Make sure to use exact syntax: `{user}` not `{User}` or `{ user }`
- Variables are case-sensitive
- Check spelling: `{membercount}` not `{member_count}`

### Delay not working

- Delay is in seconds, not milliseconds
- Max delay is 3600 seconds (1 hour)
- If bot restarts during delay, role won't be assigned

## Best Practices

### Message Writing

✅ **Good:**
```
Welcome {user} to {server}! 🎉
Hey {username}! Check out #rules to get started.
{user} is member #{membercount}!
```

❌ **Avoid:**
```
Welcome <@12345> to the server (hardcoded ID)
Welcome user to the server (missing variables)
WELCOME!!!!! (too many exclamations/caps)
```

### Channel Organization

```
#welcome - Public welcome messages
#goodbye - Public goodbye messages
#new-members - Special channel for new people
#bot-logs - Private admin logging
```

### Role Setup

1. **@Everyone** - Base permissions
2. **@Bot** - Bot's role (high in hierarchy)
3. **@Admin** - Admin roles
4. **@Moderator** - Mod roles
5. **@Verified** - Post-verification role
6. **@Member** - Auto-assigned role
7. **@Unverified** - Pre-verification role (lowest)

### Performance

- Welcome images take ~500ms to generate
- Use images sparingly on large servers
- Auto-role delay can help with raid protection
- Logging is lightweight, safe to enable

## Integration with Other Phases

### With Verification (Phase 2)

```bash
# Verification first, then welcome
# User joins → gets @Unverified → DM with captcha → verified → @Verified → welcome message
/setup verification enabled:True dm_on_join:True
/setup welcome enabled:True
```

### With Tickets (Phase 4 - upcoming)

```bash
# Welcome message can direct to ticket system
/setup welcome message:Welcome {user}! Need help? Use /ticket create
```

## Next Steps

- **Phase 4**: Ticket system with claiming and transcripts
- **Phase 5**: Web dashboard for configuration
- **Plugins**: Custom welcome messages per user type

## Support

Check logs for errors:
```bash
tail -f ./logs/slopeguardian.log
```

View current config:
```bash
/setup view
```

Test with an alt account or ask a friend to join!
