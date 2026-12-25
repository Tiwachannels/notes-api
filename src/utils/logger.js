import winston from 'winston';
import { env } from '../config/env.js';

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

// Production: one JSON object per line. Log tools (and the host's log page) can search and filter it.
const jsonFormat = combine(timestamp(), errors({ stack: true }), json());

// Development: a short coloured line that is pleasant to read in the terminal.
const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: timestamp, stack, ...meta }) => {
    const extra = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}: ${stack || message}${extra}`;
  }),
);

//The app only prints. It never writes log files: the platform (or your terminal) collects the output
// This is rule XI of "the twelve-factor-app", and it also suits hosts whose disk is wiped on every restart.
export const logger = winston.createLogger({
  level: env.logLevel,
  format: env.isProduction ? jsonFormat : devFormat,
  // silent while testing, so the test report stays readable
  transports: [new winston.transports.Console({ silent: env.nodeEnv === 'test' })],
  exitOnError: false,
});

/** Lets morgan write its request lines through winston. */
export const httpLogStream = {
  write: (message) => logger.http(message.trim()),
};
