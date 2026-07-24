# Stock Scanner

Initiated as a "local only" product to scan for relevant stocks. 7-24-26

Local Next.js **morning pre-market** scanner for extended-hours movers.

## Filters

- Market cap between **$100M** and **$90B**
- Extended-hours move from the **last regular close** greater than **4%**

## How it works

- **Change From Close** = pre-market or after-hours price vs the last regular-session close  
  (not the regular day % and not the open gap)
- **4:00–9:30 AM ET:** live pre-market quotes
- **After the close:** after-hours / overnight quotes vs today’s regular close

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Data is pulled from TradingView’s live extended-hours scanner, with float /
short-interest enrichment from Yahoo Finance — no API key required.
