# ROCN PokeScan Pro

Point your camera at a Pokemon card and get its real price — 15 AI vision providers, automatic fallback, bring your own key.

## Live

https://rocn-pokescan-pro.559rocn.workers.dev

## What it does

- Scan a Pokemon card with your camera and get its market price
- 15 vision-capable AI providers with automatic fallback — if one fails, the next picks it up
- Bring your own API key; your keys stay on your device
- Pack scanner, grading calculator, portfolio and trade binder

## Stack

TypeScript · React · Vite · Cloudflare Workers

## Run it

```bash
npm install
npm run build
```

Deploy the worker with your own Cloudflare account. API keys are yours — set them in the app Settings, never in the code.

## License

MIT
