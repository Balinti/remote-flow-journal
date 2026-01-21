# Remote Flow Journal

A freelancer proof-of-work payment journal that turns your calendar activity into client-ready timesheets, weekly status updates, and invoice narratives—no manual journaling required.

**Live URL:** https://remote-flow-journal.vercel.app

## File Structure

```
remote-flow-journal/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── exports/increment/route.ts    # Export metering API
│   │   │   ├── generate/weekly-pack/route.ts # Weekly pack generation (AI/fallback)
│   │   │   ├── me/plan/route.ts              # User plan info API
│   │   │   └── stripe/
│   │   │       ├── checkout/route.ts         # Stripe checkout session
│   │   │       └── webhook/route.ts          # Stripe webhook handler
│   │   ├── app/page.tsx                      # Main workspace
│   │   ├── auth/callback/route.ts            # OAuth callback
│   │   ├── pricing/page.tsx                  # Pricing page
│   │   ├── page.tsx                          # Landing page
│   │   ├── layout.tsx                        # Root layout
│   │   └── globals.css                       # Global styles
│   ├── components/
│   │   ├── ui/                               # shadcn/ui components
│   │   ├── workspace/
│   │   │   ├── ClientManager.tsx             # Client CRUD
│   │   │   ├── WorkItemForm.tsx              # Add work items
│   │   │   ├── WorkItemList.tsx              # Work item list with filters
│   │   │   ├── WeeklyPackGenerator.tsx       # Generate timesheets/reports
│   │   │   └── SavePrompt.tsx                # Sign-in prompt
│   │   ├── GoogleAuth.tsx                    # Google OAuth component
│   │   └── Header.tsx                        # App header with nav
│   ├── hooks/
│   │   └── use-toast.ts                      # Toast notifications
│   └── lib/
│       ├── supabase/
│       │   ├── shared-auth.ts                # Shared Supabase (auth only)
│       │   └── app-data.ts                   # App Supabase (data)
│       ├── local-storage.ts                  # localStorage data management
│       ├── types.ts                          # TypeScript types
│       └── utils.ts                          # Utilities
├── supabase/
│   └── migrations/
│       ├── 001_schema.sql                    # Database schema
│       └── 002_rls.sql                       # Row-level security policies
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## Database Schema (Supabase)

### App Data Tables (use env vars for connection)

```sql
-- Profiles table
CREATE TABLE profiles (
  user_id UUID PRIMARY KEY,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clients table
CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  hourly_rate NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Work items table
CREATE TABLE work_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  note TEXT,
  work_date DATE NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  billable BOOLEAN DEFAULT TRUE,
  confirmed BOOLEAN DEFAULT TRUE,
  source TEXT DEFAULT 'manual' CHECK (source IN ('manual', 'calendar', 'sample')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Generated artifacts table
CREATE TABLE generated_artifacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('weekly_pack')),
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Usage counters for metering
CREATE TABLE usage_counters (
  user_id UUID NOT NULL,
  month DATE NOT NULL,
  exports_count INTEGER DEFAULT 0,
  PRIMARY KEY (user_id, month)
);

-- Subscriptions table
CREATE TABLE subscriptions (
  user_id UUID PRIMARY KEY,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  status TEXT,
  price_id TEXT,
  current_period_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Shared Auth Table (DO NOT CREATE - already exists)

```sql
-- user_tracking table (hardcoded shared instance)
-- app="remote-flow-journal" for this app
```

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| /api/generate/weekly-pack | POST | Generate timesheet, status update, and invoice narrative |
| /api/exports/increment | POST | Increment export counter for logged-in users (metering) |
| /api/me/plan | GET | Get user current plan and limits |
| /api/stripe/checkout | POST | Create Stripe checkout session for Pro upgrade |
| /api/stripe/webhook | POST | Handle Stripe webhook events (subscription updates) |

## UI Pages

| Page | Path | Description |
|------|------|-------------|
| Landing | / | Hero with Try it now button, features, benefits |
| Workspace | /app | Core app - client management, work items, weekly pack generation |
| Pricing | /pricing | Free vs Pro comparison, FAQ |
| Auth Callback | /auth/callback | OAuth redirect handler |

## Environment Variables

### Used from Vercel Team/Shared:

| Variable | Purpose | Status |
|----------|---------|--------|
| NEXT_PUBLIC_SUPABASE_URL | App data Supabase URL | Required for cloud sync |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | App data Supabase anon key | Required for cloud sync |
| SUPABASE_SERVICE_ROLE_KEY | Server-side Supabase admin | Required for webhooks |
| STRIPE_SECRET_KEY | Stripe API key | Required for payments |
| NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY | Stripe public key | Required for payments |
| STRIPE_WEBHOOK_SECRET | Stripe webhook verification | Optional (dev mode if missing) |
| OPENAI_API_KEY | OpenAI for AI generation | Optional (fallback if missing) |

### Project-Specific:

| Variable | Purpose | Value |
|----------|---------|-------|
| NEXT_PUBLIC_APP_URL | App URL for redirects | https://remote-flow-journal.vercel.app |
| NEXT_PUBLIC_STRIPE_PRO_PRICE_ID | Stripe Pro price ID | Required for upgrade button |

## Features

### Anonymous Mode (No Login Required)
- Create 1 client (Free limit)
- Add work items manually or import sample data
- Parse calendar events from text
- Review and confirm work items
- Generate weekly pack (timesheet, status, invoice)
- 1 golden export free (CSV download)
- 3 exports/month after golden export

### Logged-In Mode
- Cloud sync across devices
- Data migration from localStorage
- Plan limits enforced server-side

### Pro Plan (9/month - Coming Soon)
- Unlimited clients
- 90-day history
- Unlimited exports
- AI-powered summaries

## Running Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Services Status

**ACTIVE:**
- Supabase (shared auth) - Google OAuth authentication
- Vercel - Hosting and deployment

**INACTIVE (needs setup):**
- NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY - Required for cloud data sync
- SUPABASE_SERVICE_ROLE_KEY - Required for server-side operations
- STRIPE_SECRET_KEY / NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY - Required for payments
- NEXT_PUBLIC_STRIPE_PRO_PRICE_ID - Required for Pro upgrade (upgrade button hidden if missing)
- OPENAI_API_KEY - Required for AI-generated summaries (falls back to template if missing)

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase (Auth + Database)
- Stripe (Payments)
- OpenAI (Optional AI generation)
