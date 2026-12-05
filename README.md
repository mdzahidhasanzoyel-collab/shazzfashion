# Shazz Fashion

Premium fashion storefront built with Next.js App Router, React, TypeScript, and Tailwind CSS.

## Development

```powershell
npm install
npm run dev
```

## Checks

```powershell
npm run lint
npm run typecheck
npm run build
```

## Browser smoke test

Install the Playwright browser once, then run the end-to-end smoke test:

```powershell
npx playwright install chromium
npm run test:e2e
```

Playwright starts the local Next.js development server and checks the homepage.

## shadcn/ui

Add components with:

```powershell
npx shadcn@latest add button
```

Use the component in React files with:

```tsx
import { Button } from "@/components/ui/button"
```
