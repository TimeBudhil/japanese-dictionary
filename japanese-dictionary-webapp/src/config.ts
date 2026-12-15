/** Base URL of the services API (D161). */
export const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) || 'http://localhost:8080'
