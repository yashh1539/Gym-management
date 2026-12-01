// Environment-driven configuration.
// The only values the browser ever sees; no secrets here.

export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL as string || '/api',
  apiMode: (import.meta.env.VITE_API_MODE as string) || 'mock', // 'mock' | 'live'
  gymName: 'Gym Manager',
  sessionExpiryHours: 12,
  debounceMs: 250,
  retryAttempts: 2,
  toastDurationMs: 3000,
} as const;
