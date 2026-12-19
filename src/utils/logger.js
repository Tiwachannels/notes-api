import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import winston from 'winston';
import { env } from '../config/env.js';

const { combine, timestamp, errors, json, colorize, printf } = winston.format;
const jsonFormat = combine(timestamp(), errors({ stack: true }), json());

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: time, stack, ...meta }) => {
    const extra = Object.keys(meta).length > 0 ? `${JSON.stringify(meta)}` : '';
    return `${time} ${level}: ${stack || message}${extra}`;
  }),
);

const transports = [
  // Silent while running tests, so test output stays readable.
  new winston.transports.Console({
    silent: env.nodeEnv === 'test',
    format: env.isProduction ? jsonFormat : devFormat,
  }),
];

//Log files are kept only while developing. In prodution the hosting platform collects
//whatever is printed to the console, and the disk is wiped on every restart anyway.
if (env.nodeEnv === 'development') {
  const logsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../logs');
  fs.mkdirSync(logsDir, { recursive: true });

  const fileOptions = { maxsize: 5 * 1024 * 1024, maxFiles: 5 };
  transports.push(
    new winston.transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error', ...fileOptions }),
    new winston.transports.File({ filename: path.join(logsDir, 'combined.log'), ...fileOptions }),
  );
}

export const logger = winston.createLogger({
  level: env.logLevel,
  format: jsonFormat,
  transports,
  exitOnError: false,
});

/* Lets morgan write its request llines through winston. */
export const httpLogStream = {
  write: (message) => logger.http(message.trim()),
};
