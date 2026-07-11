import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import type { Params } from 'nestjs-pino';
import type { Options } from 'pino-http';
import pretty from 'pino-pretty';

const NEST_LEVEL_LABELS: Record<number, string> = {
  10: 'VERBOSE',
  20: 'DEBUG',
  30: 'LOG',
  40: 'WARN',
  50: 'ERROR',
  60: 'FATAL',
};

const nestTimestampFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  day: '2-digit',
  month: '2-digit',
});

function createNestStyleStream() {
  return pretty({
    colorize: true,
    singleLine: true,
    ignore: 'pid,hostname,req,res,responseTime,context,time,level',
    messageFormat: (log, messageKey, _levelLabel, { colors }) => {
      const levelNum = typeof log.level === 'number' ? log.level : 30;
      const label = NEST_LEVEL_LABELS[levelNum] ?? 'LOG';
      const colorizedLabel =
        levelNum >= 50
          ? colors.red(label)
          : levelNum === 40
            ? colors.yellow(label)
            : levelNum === 20
              ? colors.magenta(label)
              : levelNum <= 10
                ? colors.cyan(label)
                : colors.green(label);

      const time = typeof log.time === 'number' ? log.time : Date.now();
      const date = nestTimestampFormatter.format(time);
      const context =
        typeof log.context === 'string' ? `[${log.context}] ` : '';
      const rawMessage: unknown = log[messageKey];
      const message =
        typeof rawMessage === 'string' ||
        typeof rawMessage === 'number' ||
        typeof rawMessage === 'boolean'
          ? String(rawMessage)
          : '';
      return `[Nest] ${process.pid}  - ${date}     ${colorizedLabel} ${context}${message}`;
    },
  });
}

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Params => {
        const isProduction =
          configService.get<string>('app.env') === 'production';

        const httpOptions: Options = {
          level: configService.get<string>('logger.level'),
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
            ],
            remove: true,
          },
          customSuccessMessage: (req, res, responseTime) =>
            `${req.method} ${req.url} ${res.statusCode} +${responseTime}ms`,
          customErrorMessage: (req, res, err) =>
            `${req.method} ${req.url} ${res.statusCode} - ${err.message}`,
        };

        return {
          pinoHttp: isProduction
            ? httpOptions
            : [httpOptions, createNestStyleStream()],
        };
      },
    }),
  ],
})
export class LoggerModule {}
