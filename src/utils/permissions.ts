import { GuildMember, PermissionsBitField, Guild } from 'discord.js';
import { GuildConfig } from '../types/index.js';

/**
 * Checks if a member has admin role based on guild config
 */
export function isAdmin(member: GuildMember, config: GuildConfig): boolean {
  // Server owner is always admin
  if (member.guild.ownerId === member.id) {
    return true;
  }

  // Check Administrator permission
  if (member.permissions.has(PermissionsBitField.Flags.Administrator)) {
    return true;
  }

  // Check configured admin roles
  if (config.admin_role_ids) {
    const adminRoles = config.admin_role_ids.split(',').filter(Boolean);
    return adminRoles.some(roleId => member.roles.cache.has(roleId));
  }

  return false;
}

/**
 * Checks if a member has moderator role based on guild config
 */
export function isModerator(member: GuildMember, config: GuildConfig): boolean {
  // Admins are also moderators
  if (isAdmin(member, config)) {
    return true;
  }

  // Check ModerateMembers permission
  if (member.permissions.has(PermissionsBitField.Flags.ModerateMembers)) {
    return true;
  }

  // Check configured mod roles
  if (config.mod_role_ids) {
    const modRoles = config.mod_role_ids.split(',').filter(Boolean);
    return modRoles.some(roleId => member.roles.cache.has(roleId));
  }

  return false;
}

/**
 * Checks if a member has support role for tickets
 */
export function isSupport(member: GuildMember, config: GuildConfig): boolean {
  // Admins and mods are support
  if (isAdmin(member, config) || isModerator(member, config)) {
    return true;
  }

  // Check configured support roles
  if (config.ticket_support_role_ids) {
    const supportRoles = config.ticket_support_role_ids.split(',').filter(Boolean);
    return supportRoles.some(roleId => member.roles.cache.has(roleId));
  }

  return false;
}

/**
 * Checks if bot can manage a role (role hierarchy check)
 */
export function canManageRole(guild: Guild, roleId: string): boolean {
  const role = guild.roles.cache.get(roleId);
  if (!role) return false;

  const botMember = guild.members.cache.get(guild.client.user!.id);
  if (!botMember) return false;

  const botHighestRole = botMember.roles.highest;
  return botHighestRole.position > role.position;
}

/**
 * Checks if bot has required permissions in a channel
 */
export function botHasChannelPermissions(
  guild: Guild,
  channelId: string,
  permissions: bigint[]
): boolean {
  const channel = guild.channels.cache.get(channelId);
  if (!channel) return false;

  const botMember = guild.members.cache.get(guild.client.user!.id);
  if (!botMember) return false;

  // @ts-ignore - channel might not have permissionsFor
  const botPermissions = channel.permissionsFor(botMember);
  if (!botPermissions) return false;

  return permissions.every(perm => botPermissions.has(perm));
}
