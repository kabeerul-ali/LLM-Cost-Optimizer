/// <reference types="vite/client" />
const base = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "" : "http://127.0.0.1:5000")).replace(/\/+$/, "");
export const apiUrl = (path: string) => `${base}${path}`;
