import { SeverityNumber } from '@opentelemetry/api-logs';
import { BatchLogRecordProcessor, LoggerProvider } from '@opentelemetry/sdk-logs';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { after } from 'next/server';

// Dedicated PostHog logs exporter. Only lines emitted through logInfo/logWarn below are
// exported; the app's existing console output and Sentry reporting are not touched.
let loggerProvider = null;
let logger = null;
let initialised = false;

function init() {
  if (initialised) return;
  initialised = true;

  const token = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `${token ? 'NEXT_PUBLIC_POSTHOG_HOST' : 'NEXT_PUBLIC_POSTHOG_KEY'} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${token ? 'NEXT_PUBLIC_POSTHOG_HOST' : 'NEXT_PUBLIC_POSTHOG_KEY'} is configured`
      );
    }
    return;
  }

  try {
    loggerProvider = new LoggerProvider({
      resource: resourceFromAttributes({ 'service.name': 'fitness-dashboard-next' }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host.replace(/\/+$/, '')}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }),
        }),
      ],
    });
    // Take the logger from the provider we built, not from the global logs API.
    logger = loggerProvider.getLogger('fitness-dashboard-next');

    // Flush queued lines when the server stops.
    const shutdown = () => {
      loggerProvider?.shutdown().catch(() => {});
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  } catch {
    loggerProvider = null;
    logger = null;
  }
}

function emit(severityNumber, severityText, body, attributes) {
  try {
    init();
    if (!logger) return;
    logger.emit({ body, severityNumber, severityText, attributes });
    // Serverless handlers can freeze before the batch timer fires, so flush after the
    // response. Outside a request scope (e.g. at boot) the batch timer sends it instead.
    try {
      after(() => loggerProvider?.forceFlush().catch(() => {}));
    } catch {
      // not in a request scope
    }
  } catch {
    // Logging must never break the app.
  }
}

export function logInfo(body, attributes) {
  emit(SeverityNumber.INFO, 'INFO', body, attributes);
}

export function logWarn(body, attributes) {
  emit(SeverityNumber.WARN, 'WARN', body, attributes);
}
