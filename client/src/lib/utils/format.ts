import { env } from '$env/dynamic/public';

const TX_BASE = (env.PUBLIC_EXPLORER_TX_BASE ?? 'https://sepolia.voyager.online/tx').replace(/\/+$/, '');
const ADDRESS_BASE = (env.PUBLIC_EXPLORER_ADDR_BASE ?? 'https://sepolia.voyager.online/contract').replace(/\/+$/, '');

export function formatStarknetAddress(addr: string | null | undefined): string | null {
  if (!addr) return null
  let s = addr.toLowerCase()
  if (!s.startsWith('0x')) s = '0x' + s
  const body = s.slice(2)
  const padded = body.padStart(64, '0')
  return '0x' + padded
}

export function txExplorerUrl(txHash: string): string {
  return `${TX_BASE}/${txHash}`
}

export function addressExplorerUrl(address: string): string {
  return `${ADDRESS_BASE}/${address}`
}
