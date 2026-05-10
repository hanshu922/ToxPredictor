/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** e.g. http://localhost:8000 — POST {VITE_API_BASE_URL}/api/predict */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
