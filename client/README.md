# Starknet + Privy Client

SvelteKit frontend styled with Skeleton and Bits UI for the Ready Wallet demo. It handles Privy authentication, orchestrates wallet creation and deployment through the backend, and showcases a counter read/write workflow on Starknet.

## Stack
- SvelteKit 2 + Svelte 5
- Skeleton design tokens + Bits UI components
- Bun-powered tooling
- TypeScript

## Quick Start

### Prerequisites
- Node.js 18+
- Bun 1.2+
- [Privy App ID](https://dashboard.privy.io) (free)

### Install
```bash
cd client
bun install
```

### Configure
```bash
cp .env.example .env.local
```

Edit `.env.local` with your project details:
```bash
# Required – get from https://dashboard.privy.io
PUBLIC_PRIVY_APP_ID=your_privy_app_id_here

# Backend API URL
PUBLIC_API_URL=http://localhost:3000  # no trailing slash

# Counter demo (read + write)
PUBLIC_CONTRACT_ADDRESS=0x... # counter contract address

# (Optional) Explorer bases (defaults to Voyager Sepolia)
# PUBLIC_EXPLORER_TX_BASE=https://sepolia.voyager.online/tx
# PUBLIC_EXPLORER_ADDR_BASE=https://sepolia.voyager.online/contract

# (Optional) Privy login methods to display (comma-separated)
# Defaults to email only. Options include: email, google, twitter, discord
# PUBLIC_PRIVY_LOGIN_METHODS=email
```

### Run
```bash
# Development (http://localhost:3001)
bun run dev

# Production build
bun run build
bun run preview  # serve the built app locally
```

## Features
- Privy login (embedded wallets + optional social login)
- Wallet creation and Ready account deployment via backend APIs
- Counter polling (1s interval) with arcade-style interaction
- Toast notifications for transactions
- Local caching of wallet metadata per Privy user (cleared on logout/user switch)

## Usage Flow
1. Visit `http://localhost:3001`
2. Log in with Privy
3. Create a Starknet wallet (if one doesn’t exist)
4. Deploy the Ready account (paymaster support optional on server)
5. Use the Increase button to send a counter transaction

### Notes
- Ensure your Privy app has Starknet Tier‑2 / Wallet API enabled.
- Without a paymaster, fund the Ready account before deploying or transacting.
- The Increase button stays disabled until the wallet is deployed.

## Environment Reference

| Variable | Description |
|----------|-------------|
| `PUBLIC_PRIVY_APP_ID` | Privy application ID from dashboard |
| `PUBLIC_API_URL` | Backend API URL (default `http://localhost:3000`) |
| `PUBLIC_CONTRACT_ADDRESS` | Counter contract used for polling fallback |
| `PUBLIC_PRIVY_LOGIN_METHODS` | Optional comma-separated login methods |

## Troubleshooting

**Privy authentication not working**
- Verify `PUBLIC_PRIVY_APP_ID`
- Confirm Privy dashboard configuration and enabled products

**Public key / raw signing fails**
- Backend must be configured with `PRIVY_APP_ID`, `PRIVY_APP_SECRET`, and `READY_CLASSHASH`
- Ensure the user is logged in and has a Starknet wallet

**Build errors**
- Run `bun run type-check` for TypeScript diagnostics
- Confirm all required environment variables are supplied

## License
MIT
