import pino from 'pino';
import { config } from '../config/index.js';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

// Ensure log directory exists
try {
  mkdirSync(dirname(config.logging.file), { recursive: true });
} catch (err) {
  // Directory might already exist
}

const transport = pino.transport({
  targets: [
    {
      target: 'pino-pretty',
      level: config.logging.level,
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    },
    {
      target: 'pino/file',
      level: config.logging.level,
      options: {
        destination: config.logging.file,
        mkdir: true,
      },
    },
  ],
});

export const logger = pino(
  {
    level: config.logging.level,
    base: {
      env: config.environment,
    },
  },
  transport
);

export default logger;
