// Central API configuration — reads from Vite env vars
// In production (same-origin deploy), use '' so requests go to the same host
const API_BASE_URL = import.meta.env.VITE_API_URL ?? 
  (import.meta.env.PROD ? '' : 'http://localhost:5000');

export default API_BASE_URL;
