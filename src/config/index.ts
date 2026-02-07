import { config as dotenvConfig } from 'dotenv';
import { BotConfig } from '../types/index.js';

// Load .env file
dotenvConfig();

/**
 * Validates and returns bot configuration from environment variables
 */
export function loadConfig(): BotConfig {
  const required = ['DISCORD_TOKEN', 'DISCORD_CLIENT_ID'];
  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return {
    discord: {
      token: process.env.DISCORD_TOKEN!,
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
    },
    database: {
      path: process.env.DATABASE_PATH || './data/slopeguardian.db',
    },
    web: {
      enabled: process.env.WEB_ENABLED !== 'false',
      port: parseInt(process.env.WEB_PORT || '3000', 10),
      host: process.env.WEB_HOST || '0.0.0.0',
    },
    session: {
      secret: process.env.SESSION_SECRET || generateRandomSecret(),
    },
    logging: {
      level: process.env.LOG_LEVEL || 'info',
      file: process.env.LOG_FILE || './logs/slopeguardian.log',
    },
    plugins: {
      enabled: process.env.PLUGINS_ENABLED !== 'false',
      path: process.env.PLUGINS_PATH || './plugins',
    },
    environment: process.env.NODE_ENV || 'development',
  };
}

function generateRandomSecret(): string {
  return Array.from({ length: 32 }, () =>
    Math.random().toString(36).substring(2)
  ).join('').substring(0, 64);
}

export const config = loadConfig();
