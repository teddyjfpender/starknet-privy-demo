import { PrivyProvider, usePrivy, type PrivyProviderProps } from '@privy-io/react-auth';
import { createElement, useEffect, useMemo, type ReactNode } from 'react';
import { updatePrivyState } from '../stores/privy';

const defaultAppearance: NonNullable<PrivyProviderProps['config']>['appearance'] = {
  theme: 'light',
  accentColor: '#0C0C4F'
};

const defaultEmbedded: NonNullable<PrivyProviderProps['config']>['embeddedWallets'] = {
  createOnLogin: 'all-users',
  requireUserPasswordOnCreate: false
};

function PrivyStateReporter() {
  const privy = usePrivy();

  useEffect(() => {
    updatePrivyState({
      ready: privy.ready,
      authenticated: privy.ready && privy.authenticated,
      user: privy.user ?? null,
      login: privy.login,
      logout: privy.logout,
      getAccessToken: privy.getAccessToken
    });
  }, [
    privy.ready,
    privy.authenticated,
    privy.user,
    privy.login,
    privy.logout,
    privy.getAccessToken
  ]);

  return null;
}

export interface PrivyBridgeProps {
  appId: string;
  loginMethods: string[];
  appearance?: PrivyProviderProps['config']['appearance'];
  embeddedWallets?: PrivyProviderProps['config']['embeddedWallets'];
  children?: ReactNode;
}

export function PrivyBridge({
  appId,
  loginMethods,
  appearance,
  embeddedWallets,
  children
}: PrivyBridgeProps) {
  const config = useMemo<NonNullable<PrivyProviderProps['config']>>(
    () => ({
      loginMethods,
      appearance: appearance ?? defaultAppearance,
      embeddedWallets: embeddedWallets ?? defaultEmbedded,
      supportedChains: [
        {
          id: 1,
          name: 'Ethereum',
          network: 'homestead',
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: {
            default: { http: ['https://rpc.ankr.com/eth'] },
            public: { http: ['https://rpc.ankr.com/eth'] }
          }
        },
        {
          id: 11155111,
          name: 'Ethereum Sepolia',
          network: 'sepolia',
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: {
            default: { http: ['https://rpc.sepolia.org'] },
            public: { http: ['https://rpc.sepolia.org'] }
          }
        }
      ]
    }),
    [loginMethods, appearance, embeddedWallets]
  );

  return createElement(
    PrivyProvider,
    { appId, config, modal: { position: 'center' } },
    createElement(PrivyStateReporter, null),
    children ?? null
  );
}
