// Vacío en producción: la SPA y el API comparten origen detrás de CloudFront.
export const apiBase = import.meta.env.VITE_API_BASE ?? '';
