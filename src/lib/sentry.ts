import * as Sentry from '@sentry/react'

const DEFAULT_DSN =
  'https://0ab87181c809d005c6e26c07b223b140@o4512526793703424.ingest.de.sentry.io/4512526866120784'

let started = false

export function initSentry() {
  if (started || typeof window === 'undefined' || import.meta.env.MODE === 'test' || import.meta.env.VITEST) return
  started = true
  const options: Sentry.BrowserOptions & { enableLogs: boolean; sendDefaultPii: boolean } = {
    dsn: import.meta.env.VITE_SENTRY_DSN || DEFAULT_DSN,
    environment: import.meta.env.MODE,
    enableLogs: true,
    sendDefaultPii: false,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
    },
    tracesSampleRate: 0.2,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] }),
    ],
    initialScope: { tags: { service: 'bloco-form' } },
  }
  Sentry.init(options)
}

export { Sentry }
export const logger = Sentry.logger
