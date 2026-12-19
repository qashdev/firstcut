// Server-side access to settings.
// The "server-only" import makes the build fail if any browser code imports
// this file, so the API key can never end up in the browser bundle.
import "server-only";
import { readConfig, type AppConfig } from "./config";

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (!cached) cached = readConfig(process.env);
  return cached;
}
