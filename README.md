<<<<<<< HEAD
# Solara DMC — Consumer Booking Engine

An independent, full-stack **Destination Management Company (DMC) Consumer Booking Engine** unifying **Hotels**, **Transfers**, and **Activities & Attractions** in a single multi-category checkout journey with multi-supplier rate aggregation, product mapping, hierarchical pricing/markup rules, instant QR e-vouchers, and a Back-Office Admin Console.

## Architecture Overview

- **Frontend (`client/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 (mobile-first, responsive consumer UI across all 21 pages + Admin Back-Office).
- **Backend (`server/`)**: Node.js + Express + TypeScript + Zod validation.
- **Database**: Embedded relational SQLite via Node's built-in `node:sqlite` (`DatabaseSync`, zero native compilation required on Windows) stored at `server/db/solara.sqlite`. A production **PostgreSQL 15+ DDL reference** is included at `server/db/schema.postgres.sql`.
- **Core Engines (`server/src/services/`)**:
  - `suppliers/adapters.ts`: Pluggable `ISupplierAdapter` registry (Direct Contracting, BedBank Alpha, GlobalBeds Beta, RideConnect, ExperienceHub).
  - `mappingEngine.ts`: Centralized supplier-to-master product mapping & board-basis normalization.
  - `searchEngine.ts`: Parallel supplier fan-out, deduplication (lowest net rate per room/board/refundability), FX conversion, TTL search caching, filtering & sorting.
  - `pricingEngine.ts`: Centralized markup rules (`global` → `category` → `destination` → `supplier` → `product`, percentage or fixed, minimum margin floor), destination tax rates, and promotional code evaluator.
  - `cartService.ts`: Unified multi-category shopping cart (`hotel` + `transfer` + `activity`), session recovery, abandoned cart email capture, and live pre-book revalidation.
  - `bookingService.ts`: Atomic transactional checkout, simulated payment gateway with idempotency, inventory decrement, loyalty points, cancellation penalty calculator & workflow.
  - `voucherService.ts`: Structured & printable HTML e-vouchers with deterministic inline SVG QR codes.

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Consumer | `guest@solaradmc.com` | `Guest@123` |
| Back-Office Admin | `admin@solaradmc.com` | `Admin@123` |

- Sample booking reference (works in guest lookup too): **`SLR-DEMO99`**
- Promo codes: **`SOLARA10`** (10% off), **`BUNDLE15`** (15% off $300+), **`TRANSFER20`** ($20 off transfers), **`FIRST50`** ($50 off $250+)
- Test payment decline card: any card ending in **`0002`**

## Quick Start

```bash
# Install root, server, and client dependencies
npm run install:all

# Start API (port 4000) and Web (port 5173) together
npm run dev

# Or build & serve as a single production process on http://localhost:4000
npm run build
npm start

# Reset and re-seed database with fresh demo inventory
npm run seed
```

## Key API Routes

- `GET /api/home` — Homepage data (featured destinations, popular hotels/activities, offers, promos, recently viewed)
- `GET /api/destinations` — Destination search & inventory counts
- `GET /api/search/hotels` | `/api/search/transfers` | `/api/search/activities` — Multi-supplier parallel search
- `GET /api/hotels/:idOrSlug` & `GET /api/activities/:idOrSlug` — Product details, rooms/tickets & time slots
- `GET/POST/PATCH/DELETE /api/cart` — Unified multi-category cart, `/api/cart/promo`, `/api/cart/revalidate`, `/api/cart/recovery-email`
- `POST /api/checkout` — Atomic multi-item booking + sandbox payment
- `GET /api/bookings`, `GET /api/bookings/:ref`, `GET /api/bookings/:ref/cancel-estimate`, `POST /api/bookings/:ref/cancel`
- `GET /api/vouchers/:code/html` — Printable QR E-Voucher
- `POST/GET /api/support/tickets` — Customer support desk
- `GET/POST/PATCH/DELETE /api/admin/*` — Back-office KPIs, markup rules, product mappings, suppliers, inventory, promo codes, bookings & cancellations
=======
# DMC
Complete DMC model
>>>>>>> cfb7656bb036fe5884b31e1d1734eca5f277cefe
