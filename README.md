# LastCrumb 🥐

A marketplace that stops good food from being thrown away. Restaurants, bakeries and cafés list their end-of-day surplus at a discount, and people nearby reserve it and pick it up before closing.

Built with **React 19 + Vite + TypeScript + Tailwind CSS v4**, using **Supabase** directly from the browser (Auth, Postgres with Row Level Security, Storage, Realtime). There is no custom backend: the database rules and a few Postgres functions do the server-side work.

## Features

**For customers**
- Browse live deals with search, category chips, dietary filters, and sort by ending soonest, biggest discount, lowest price or **nearest to me** (browser location)
- Deal page with live stock updates, a pickup window countdown and a quantity picker
- One-tap reservation that can't oversell (it runs in one database transaction). You get a 6-character **pickup code** and pay at the store
- Order ticket that switches to "Enjoy your meal!" as soon as the store confirms the pickup (Realtime)
- Free cancellation, which puts the stock back on sale
- Favourite stores, plus a personal tally of meals saved, money saved and CO₂ avoided

**For businesses**
- Store profile with logo, cover photo, address and a map pin
- Dashboard: today's revenue, open reservations, live listings, meals rescued and a 7-day chart
- Create, edit, pause or delete listings, with quick-discount buttons and a live preview. **Duplicate** re-lists yesterday's item for today
- Live orders board: a toast pops up for each new reservation. Confirm pickups by code or with one click, and search orders

## Setup (about 5 minutes)

1. **Create a Supabase project** at [supabase.com](https://supabase.com).
2. **Run the schema**: in Supabase → *SQL Editor* → *New query*, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. It creates the tables, security policies, functions, Realtime publication and the `images` storage bucket.
3. **Add your keys**: copy `.env.example` to `.env.local` and fill in the values from Supabase → *Project Settings* → *API*:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   # optional: VITE_CURRENCY=PKR   (default USD)
   ```
4. **(Optional, for local testing)** In Supabase → *Authentication* → *Sign In / Providers* → *Email*, turn off **Confirm email** so new accounts can sign in straight away.
5. **Run it**:
   ```
   npm install
   npm run dev
   ```
   Then open http://localhost:5173.

### Try the full flow
1. Sign up with **"I sell food"**, create your store, then post a listing whose pickup window includes now.
2. In another browser (or a private window), sign up with **"I want food"** and reserve that listing.
3. Watch the reservation appear live on the store's **Orders** page. Type the customer's code into **Confirm a pickup**, and the customer's ticket flips to "picked up".

## Project structure

```
supabase/schema.sql          tables, RLS policies, RPCs, storage, realtime
src/
  lib/                       supabase client, types, formatting, geo helpers
  context/AuthContext.tsx    session + profile + business for the signed-in user
  components/                layout, guards, cards, image upload, shared UI
  pages/                     landing, auth, browse, deal, store, orders, favorites, account
  pages/business/            setup, dashboard, listings, listing form, live orders
```

## How the "no backend" part stays safe
- **Row Level Security** on every table. Anyone can read stores and listings. Only the owner can change their own store and listings. Orders can only be seen by the customer who placed them and the store that received them.
- Orders are **never inserted directly**. `reserve_listing`, `cancel_order` and `complete_order` are `security definer` Postgres functions that lock the row, check stock and the pickup window, and update everything in one transaction.
- Image uploads are limited to a folder named after the uploader's user id.

## Scripts
| | |
|---|---|
| `npm run dev` | start the dev server |
| `npm run build` | type-check and build for production into `dist/` |
| `npm run typecheck` | TypeScript only |
| `npm run preview` | serve the production build |
