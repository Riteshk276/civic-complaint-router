import process, { loadEnvFile } from 'node:process';
import console from 'node:console';
import { URL } from 'node:url';

const { fetch, AbortSignal } = globalThis;

try {
  loadEnvFile('.env.local');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.');
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(new URL('/auth/v1/settings', url), { headers: { apikey: key }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const settings = await response.json();
    console.log('Supabase project answers.');
    if (typeof settings.external?.anonymous_users !== 'boolean') throw new Error('Anonymous sign-in setting is unavailable.');
    console.log(`Anonymous sign-ins are ${settings.external.anonymous_users ? 'on' : 'off'}.`);
    if (!settings.external.anonymous_users) process.exitCode = 1;
  } catch (error) {
    console.error(`Supabase check failed: ${error.message}`);
    process.exitCode = 1;
  }
}
