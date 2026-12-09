/** True when the app runs on built-in test data, without Keycloak or a backend (`VITE_DEMO=true`). */
export const DEMO_MODE = import.meta.env.VITE_DEMO === "true";
