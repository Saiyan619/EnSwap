# EnSwapp

A decentralized exchange (AMM) on **Solana devnet**. Swap tokens, create liquidity pools, and earn fees by providing liquidity, all directly against an on-chain Anchor program.

This repo is the web frontend. The smart contract lives here: **[EnSwapp smart contract](https://github.com/Saiyan619/enswap-amm)**

<img width="1920" height="1501" alt="image" src="https://github.com/user-attachments/assets/aacb10dd-6e9e-4f0d-999b-560922a38206" />


## What it can do

- **Swap**: trade any two tokens that share a pool. Quotes are calculated with the same integer maths as the contract, showing the rate, price impact, fee and minimum received.
- **Create pools**: pair any two tokens and choose a fee tier (0.01%, 0.05%, 0.3% or 1%). Duplicate pairs are blocked.
- **Add liquidity**: deposit both tokens and receive LP tokens. The first depositor sets the starting price. After that, deposits follow the pool ratio.
- **Remove liquidity**: burn LP tokens to withdraw your share of both reserves.
- **Explore**: browse every pool with its reserves, and open a pool for details.
- **Slippage protection**: every swap, deposit and withdrawal reverts on-chain if the result is worse than your tolerance.

## How it works

Each pool holds two token reserves and prices trades on a constant-product curve (`x · y = k`):

```
amount_in_after_fee = amount_in × (10000 − fee_bps) / 10000
amount_out          = reserve_out × amount_in_after_fee / (reserve_in + amount_in_after_fee)
```

Liquidity providers receive LP tokens for their share of the pool. The first deposit mints `√(a × b)` LP tokens, with 1000 units permanently locked. Swap fees stay in the reserves, so the value behind each LP token grows over time.

## Screenshots
<img width="1920" height="1278" alt="image" src="https://github.com/user-attachments/assets/5feb9804-5d6c-4a64-80be-4ea830fb3c50" />
<img width="1920" height="2622" alt="image" src="https://github.com/user-attachments/assets/7db3e807-d758-4f75-9b40-1538fb8e94dc" />
<img width="1920" height="1762" alt="image" src="https://github.com/user-attachments/assets/76a4b7ac-79ac-4976-b011-98522931fc86" />
<img width="1920" height="1554" alt="image" src="https://github.com/user-attachments/assets/5c703bd9-a7f0-4a97-ae8a-6e72cd04313f" />

## Tech stack

- React 18, TypeScript and Vite
- Tailwind CSS, shadcn/ui and Recharts
- Anchor (`@coral-xyz/anchor`), `@solana/web3.js` and `@solana/spl-token`
- Solana Wallet Adapter, including Mobile Wallet Adapter
- TanStack Query

## Getting started

You need Node.js 18+ and a Solana wallet (for example Phantom or Solflare) set to **devnet**, with some devnet SOL.

```bash
git clone https://github.com/Saiyan619/EnSwap.git
cd EnSwap
npm install
npm run dev
```

Then open http://localhost:5173.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Program

| | |
| --- | --- |
| Network | Solana devnet |
| Program ID | [`F4dfAy46FYa11G28VkreEirfqdfPw3ptgmd8rwQffsYS`](https://explorer.solana.com/address/F4dfAy46FYa11G28VkreEirfqdfPw3ptgmd8rwQffsYS?cluster=devnet) |
| IDL | [`src/idl/enswap.json`](src/idl/enswap.json) |

## Project structure

```
src/
├── program-hooks/   # Reads and transactions against the program (pools, swap, liquidity)
├── swap/            # Swap page and token inputs
├── pools/           # Positions, create pool, add and remove liquidity
├── explore/         # All pools table
├── poolDetails/     # Single pool page and charts
├── global/          # Navbar, footer and shared UI pieces
├── contexts/        # Wallet, React Query and routing providers
└── idl/             # Anchor IDL of the program
```

## Note

This runs on devnet, where tokens have no market price. TVL, volume, fees, APR and the charts are placeholder values for now. Reserves, LP balances, pool shares and swap quotes come from the chain.
