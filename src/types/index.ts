import { Client, Collection, ChatInputCommandInteraction, SlashCommandBuilder, ButtonInteraction, ModalSubmitInteraction, Guild } from 'discord.js';
import Database from 'better-sqlite3';

// Extended Discord Client
export interface BotClient extends Client {
  commands: Collection<string, Command>;
  db: Database.Database;
}

// Command structure
export interface Command {
  data: SlashCommandBuilder | any;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
  permissions?: bigint[];
  category?: string;
}

// Guild configuration
export interface GuildConfig {
  guild_id: string;
  prefix: string;
  language: string;
  timezone: string;

  // Verification
  verification_enabled: number;
  verification_channel_id: string | null;
  verified_role_id: string | null;
  unverified_role_id: string | null;
  captcha_type: 'image' | 'math';
  captcha_length: number;
  captcha_timeout: number;
  captcha_attempts: number;
  captcha_cooldown: number;
  kick_on_fail: number;
  dm_on_join: number;

  // Welcome
  welcome_enabled: number;
  welcome_channel_id: string | null;
  welcome_message: string | null;
  welcome_dm_enabled: number;
  welcome_dm_message: string | null;
  welcome_image_enabled: number;
  goodbye_enabled: number;
  goodbye_channel_id: string | null;
  goodbye_message: string | null;

  // Auto-role
  autorole_enabled: number;
  autorole_ids: string;
  autorole_delay: number;

  // Tickets
  ticket_enabled: number;
  ticket_category_id: string | null;
  ticket_log_channel_id: string | null;
  ticket_support_role_ids: string;
  ticket_message: string | null;
  ticket_max_open: number;
  ticket_transcript_enabled: number;

  // Logging
  log_channel_id: string | null;
  log_joins: number;
  log_leaves: number;
  log_messages: number;
  log_moderation: number;
  log_verification: number;
  log_tickets: number;

  // Moderation
  mod_role_ids: string;
  admin_role_ids: string;

  created_at: string;
  updated_at: string;
}

// Verification session
export interface VerificationSession {
  id: string;
  guild_id: string;
  user_id: string;
  captcha_answer_hash: string;
  captcha_salt: string;
  attempts_remaining: number;
  status: 'pending' | 'completed' | 'failed' | 'expired';
  created_at: string;
  expires_at: string;
  cooldown_until: string | null;
}

// Ticket
export interface Ticket {
  id: number;
  guild_id: string;
  channel_id: string;
  user_id: string;
  ticket_number: number;
  subject: string | null;
  status: 'open' | 'closed' | 'archived';
  claimed_by: string | null;
  created_at: string;
  closed_at: string | null;
  closed_by: string | null;
}

// Ticket message for transcripts
export interface TicketMessage {
  id: number;
  ticket_id: number;
  user_id: string;
  content: string;
  attachments: string;
  created_at: string;
}

// Guild counter
export interface GuildCounter {
  guild_id: string;
  counter_type: string;
  value: number;
}

// Verification panel
export interface VerificationPanel {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string;
  created_at: string;
}

// Ticket panel
export interface TicketPanel {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string;
  title: string;
  description: string | null;
  button_label: string;
  button_emoji: string;
  created_at: string;
}

// Captcha result
export interface CaptchaResult {
  text: string;
  buffer: Buffer;
  hash: string;
  salt: string;
}

// Plugin system
export interface Plugin {
  name: string;
  version: string;
  description: string;
  author: string;

  onLoad?(client: BotClient): Promise<void>;
  onUnload?(client: BotClient): Promise<void>;
  onGuildAdd?(guild: Guild, client: BotClient): Promise<void>;
  onGuildRemove?(guild: Guild, client: BotClient): Promise<void>;

  commands?: Command[];
  buttons?: ButtonHandler[];
  modals?: ModalHandler[];
  events?: PluginEvent[];
}

export interface ButtonHandler {
  customId: string | RegExp;
  execute: (interaction: ButtonInteraction, client: BotClient) => Promise<void>;
}

export interface ModalHandler {
  customId: string | RegExp;
  execute: (interaction: ModalSubmitInteraction, client: BotClient) => Promise<void>;
}

export interface PluginEvent {
  name: string;
  once?: boolean;
  execute: (...args: any[]) => Promise<void>;
}

// Configuration
export interface BotConfig {
  discord: {
    token: string;
    clientId: string;
    clientSecret?: string;
  };
  database: {
    path: string;
  };
  web: {
    enabled: boolean;
    port: number;
    host: string;
  };
  session: {
    secret: string;
  };
  logging: {
    level: string;
    file: string;
  };
  plugins: {
    enabled: boolean;
    path: string;
  };
  environment: string;
}
