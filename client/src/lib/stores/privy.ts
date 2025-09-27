import type { PrivyInterface, User } from '@privy-io/react-auth';
import { writable, type Writable } from 'svelte/store';

export interface PrivyState {
  ready: boolean;
  authenticated: boolean;
  user: User | null;
  login?: PrivyInterface['login'];
  logout?: PrivyInterface['logout'];
  getAccessToken?: PrivyInterface['getAccessToken'];
}

const initialState: PrivyState = {
  ready: false,
  authenticated: false,
  user: null
};

export const privyState: Writable<PrivyState> = writable(initialState);

export function updatePrivyState(patch: Partial<PrivyState>) {
  privyState.update((current) => ({ ...current, ...patch }));
}

export function resetPrivyState() {
  privyState.set(initialState);
}
