import { env } from '$env/dynamic/public';

export const API_BASE = (env.PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
export const DEFAULT_COUNTER_ADDRESS =
  env.PUBLIC_CONTRACT_ADDRESS ?? env.PUBLIC_COUNTER_CONTRACT ?? '';
