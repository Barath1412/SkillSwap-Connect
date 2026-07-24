# SkillSwap-Connect — Project State Audit
> Generated: 2026-07-24 | Based on: 1 commit, read-only pass. No fixes applied.

---

## 1. Backend Reality

### Routes & Controllers

#### `authRoutes.js` → `authController.js`

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | POST | `/api/auth/register` | `register` | No | Validates name/email/password, hashes password with bcrypt, creates User doc, returns JWT + bare user object (`id`, `name`, `email`). |
| 2 | POST | `/api/auth/login` | `login` | No | Looks up user by email, compares bcrypt hash, returns JWT + bare user object. |
| 3 | GET | `/api/auth/me` | `me` | Yes | Returns full User document minus `passwordHash`. |

All three functions are fully implemented — no stubs.

---

#### `listingRoutes.js` → `listingController.js`

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | GET | `/api/listings` | `getListings` | No | Filters by `status`, `q` (text search), `category`, `type`, price range, skills; supports sort + pagination; populates `owner` (name, avatar, rating, reviewCount). |
| 2 | GET | `/api/listings/:id` | `getListing` | No | Fetches single listing, increments `views`, returns listing + up to 4 related listings in same category. |
| 3 | POST | `/api/listings` | `createListing` | Yes | Creates listing, sets `owner` from token; copies `pricing.basic.price` to `price` field. |
| 4 | PUT | `/api/listings/:id` | `updateListing` | Yes | Validates ownership, applies `Object.assign(listing, req.body)`, saves. |
| 5 | DELETE | `/api/listings/:id` | `deleteListing` | Yes | Validates ownership, deletes listing. |
| 6 | GET | `/api/listings/user/my-listings` | `getUserListings` | Yes | Returns paginated listings owned by the authenticated user. |
| 7 | PATCH | `/api/listings/:id/toggle-status` | `toggleListingStatus` | Yes | Toggles listing status between `active` and `paused`. |

> ⚠️ **Route ordering bug:** Route `/api/listings/user/my-listings` is declared AFTER `/api/listings/:id` in `listingRoutes.js` (line 13 after line 7). Express will match `user` as the `:id` parameter, so `GET /api/listings/user/my-listings` will **never be reached** — it will hit `getListing` with `id = "user"` and return 404/CastError.

All controller functions are fully implemented (no stubs).

---

#### `dealRoutes.js` → `dealController.js`

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | POST | `/api/deals` | `createDeal` | Yes | Creates deal for a listing (not the user's own), prevents duplicate pending deals, creates initial Message if `message` provided, creates Notification for seller. |
| 2 | GET | `/api/deals/me` | `getUserDeals` | Yes | Returns paginated deals where user is buyer or seller; supports `status` and `role` query params. |
| 3 | GET | `/api/deals/:id` | `getDeal` | Yes | Fetches single deal + messages; validates user is buyer or seller. |
| 4 | PUT | `/api/deals/:id` | `updateDealStatus` | Yes | Validates status transition via a hardcoded FSM; sets `startDate`/`completedAt` on relevant transitions; creates Notification for the counterparty. |
| 5 | POST | `/api/deals/:id/milestones` | `addMilestone` | Yes | Appends milestone to deal; only seller can add. |
| 6 | POST | `/api/deals/:id/deliverables` | `submitDeliverable` | Yes | Appends deliverable to deal; only seller can submit; notifies buyer. |

> ⚠️ **Notification bug in `createDeal` (line 67):** The notification message uses `${req.user.name}` but `req.user` from the JWT only contains `{ id, email }` — there is no `name` in the token payload. The notification will always show `undefined has proposed a deal`.

All functions are fully implemented.

---

#### `barterRoutes.js` → `barterController.js`

All routes apply `auth` middleware via `router.use(auth)` (line 12).

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | GET | `/api/barter/matches` | `findMatches` | Yes | Fetches user's barter listings; collects offered/wanted skills; queries other active barter listings; scores matches via Levenshtein-based algorithm; returns top N ranked matches. |
| 2 | POST | `/api/barter/proposal` | `createProposal` | Yes | Creates a `Deal` document of `mode: 'barter'`; validates listing exists and is of type `barter`. |
| 3 | GET | `/api/barter/skills/categories` | `getSkillCategories` | Yes | Returns a hardcoded static list of 6 skill categories. |
| 4 | GET | `/api/barter/skills/popular` | `getPopularSkills` | Yes | Runs MongoDB aggregation on `skillsOffered` across barter listings; returns top 50 skills by count. |

All functions are fully implemented.

---

#### `messageRoutes.js` → `messageController.js`

All routes apply `auth` middleware via `router.use(auth)` (line 16).

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | POST | `/api/messages/conversation` | `getOrCreateConversation` | Yes | Finds or creates a Conversation doc; sets type to `deal` if dealId provided; initialises `unreadCounts`. |
| 2 | GET | `/api/messages/conversations` | `getConversations` | Yes | Returns paginated active conversations for the user; populates lastMessage, participants, deal, listing. |
| 3 | PATCH | `/api/messages/conversation/:conversationId/archive` | `archiveConversation` | Yes | Sets conversation `status` to `archived`. |
| 4 | GET | `/api/messages/conversation/:conversationId/messages` | `getMessages` | Yes | Returns paginated messages reversed (oldest first); marks messages as read and resets unread count. |
| 5 | POST | `/api/messages/conversation/:conversationId/messages` | `sendMessage` | Yes | Creates Message doc; updates Conversation's lastMessage and increments recipient unread count. |
| 6 | PATCH | `/api/messages/conversation/:conversationId/read` | `markAsRead` | Yes | Marks all unread messages in conversation as read; resets unread count. |
| 7 | DELETE | `/api/messages/message/:messageId` | `deleteMessage` | Yes | Deletes message; only sender can delete. |
| 8 | GET | `/api/messages/unread-count` | `getUnreadCount` | Yes | Sums unread counts from all active conversations for the user. |

> ⚠️ **`sendMessage` takes `conversationId` from `req.body` (line 141) but the route passes it via `req.params.conversationId`**. The body field `conversationId` is destructured but never used — the controller then calls `Conversation.findById(conversationId)` with the body value (undefined) instead of `req.params.conversationId`. Messages will always fail with a Mongoose cast error.

All functions are implemented, though `sendMessage` has the param/body mismatch bug above.

---

#### `paymentRoutes.js` → `paymentController.js`

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | POST | `/api/payments/webhook` | `handleWebhook` | No | Stripe webhook; verifies signature; handles `payment_intent.succeeded` and `payment_intent.payment_failed`. |
| 2 | POST | `/api/payments/create-intent` | `createPaymentIntent` | Yes | Creates Payment doc + Stripe PaymentIntent; returns `clientSecret` and `paymentId`. |
| 3 | POST | `/api/payments/confirm` | `confirmPayment` | Yes | Retrieves PaymentIntent from Stripe; if `succeeded`, marks Payment completed and Deal accepted. |
| 4 | POST | `/api/payments/release-escrow` | `releaseEscrow` | Yes | Sets `escrowStatus: released`; marks Deal completed; increments seller's `earnings`. |
| 5 | POST | `/api/payments/refund` | `requestRefund` | Yes | Calls Stripe refund API; updates Payment and Deal status. |
| 6 | GET | `/api/payments/history` | `getPaymentHistory` | Yes | Returns paginated payments where user is payer or payee. |
| 7 | GET | `/api/payments/:paymentId` | `getPaymentDetails` | Yes | Returns single payment; validates user is buyer or seller of the associated deal. |

> ⚠️ **`STRIPE_SECRET_KEY` is called at module load time** (line 1: `const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)`). If this env var is missing, the entire `paymentController.js` will be instantiated with `stripe(undefined)`, which will NOT throw immediately but will throw on first Stripe API call. The backend will start but all payment routes will crash at runtime.
>
> ⚠️ **`handleWebhook` (line 307):** If `STRIPE_WEBHOOK_SECRET` is undefined, `stripe.webhooks.constructEvent(body, sig, undefined)` will throw — so webhook verification always fails without this env var.
>
> ⚠️ **`releaseEscrow` (line 165):** Updates `seller.earnings` but the `User` model field is `earnings` ✓. However no real Stripe transfer is made — a comment says "In a real implementation, you would transfer to seller's Stripe account". Escrow release is therefore a ledger-only update, not an actual fund transfer.

All functions are implemented.

---

#### `searchRoutes.js` → `searchController.js`

No auth middleware — all routes are public.

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | GET | `/api/search/trending` | `getTrendingSearches` | No | Aggregates most common categories, skills, and tags across active listings. |
| 2 | GET | `/api/search/suggestions` | `getSearchSuggestions` | No | Returns title/skill/tag suggestions for a query ≥ 2 chars. |
| 3 | GET | `/api/search` | `searchListings` | No | Advanced search via aggregation pipeline; optionally adds recommendations if `req.user?.id` is present (no auth check). |

> ⚠️ **`searchListings` (lines 55-61 and 64-71):** When both `type` and `skills` filters are applied, both branches set `searchQuery.$or`, with the skills branch overwriting the type/price `$or`. One filter silently loses. This is a logic bug, not a crash.

All functions are implemented.

---

#### `adminRoutes.js` → `adminController.js`

All routes apply `auth` then `isAdmin` middleware.

| # | Method | Full Path | Controller Fn | Auth? | What it does |
|---|--------|-----------|---------------|-------|--------------|
| 1 | GET | `/api/admin/dashboard` | `getDashboardStats` | Yes+Admin | Returns counts (users, listings, deals), total revenue from completed payments, recent 5 of each entity, and growth metrics for last month/week. |
| 2 | GET | `/api/admin/users` | `getUsers` | Yes+Admin | Paginated user list with search, status, role filters. Uses `-password` select (note: model field is `passwordHash` so `-password` selects nothing harmful but also won't filter the actual hash field). |
| 3 | PUT | `/api/admin/users/:userId` | `updateUser` | Yes+Admin | `findByIdAndUpdate` with any body; prevents admin changing own role. |
| 4 | DELETE | `/api/admin/users/:userId` | `deleteUser` | Yes+Admin | Deletes user + cascades to their listings and deals. |
| 5 | GET | `/api/admin/listings` | `getListings` | Yes+Admin | Paginated listing list with search/status/category/type filters. |
| 6 | PUT | `/api/admin/listings/:listingId` | `updateListing` | Yes+Admin | `findByIdAndUpdate` with any body. |
| 7 | DELETE | `/api/admin/listings/:listingId` | `deleteListing` | Yes+Admin | Deletes listing + cascades to related deals. |
| 8 | GET | `/api/admin/deals` | `getDeals` | Yes+Admin | Paginated deal list with status/search filters. |
| 9 | PUT | `/api/admin/deals/:dealId` | `updateDeal` | Yes+Admin | `findByIdAndUpdate` with any body. |
| 10 | GET | `/api/admin/payments` | `getPayments` | Yes+Admin | Paginated payment list. Uses `.populate('payer receiver deal')` but the Payment model field is `payee` not `receiver` — `receiver` population will silently produce null. |
| 11 | PUT | `/api/admin/payments/:paymentId` | `updatePayment` | Yes+Admin | `findByIdAndUpdate`. Also uses `.populate('payer receiver deal')` with same bug. |
| 12 | GET | `/api/admin/analytics` | `getAnalytics` | Yes+Admin | Returns time-series aggregations for user/listing/deal/revenue growth over 7d, 30d, or 90d, plus category and type breakdowns. |

> ⚠️ **`isAdmin` checks `req.user.role === 'admin'`** (line 9). The JWT payload only contains `{ id, email }` (set in `authController.js` lines 13, 29). `req.user.role` will always be `undefined`, so the `isAdmin` middleware will **always return 403 "Admin access required"** for every admin route — the entire admin panel is inaccessible.

All functions are implemented; admin access is gated by a broken role check.

---

### Mongoose Models

#### `User.js`
| Field | Type | Used in controllers? |
|-------|------|---------------------|
| `name` | String, required | ✅ read in register, me, search |
| `email` | String, required, unique | ✅ register, login, me |
| `passwordHash` | String, required | ✅ register (hash), login (compare) |
| `role` | String enum seeker/provider/both | ⚠️ set on register but **never put in JWT** — `isAdmin` checks `req.user.role` which is always undefined |
| `skills` | [String] | ✅ set on register, read in getListing populate |
| `bio` | String | ✅ read in getListing populate |
| `avatar` | String | ✅ read in getListing populate |
| `location` | String | ❌ never read/written by any controller (Profile page calls `/api/users/profile` which doesn't exist) |
| `website` | String | ❌ never read/written by any existing controller |
| `portfolio` | [{title, description, imageUrl, projectUrl, skills}] | ✅ populated in getListing but ❌ no write endpoint |
| `rating` | Number | ✅ populated in listings/deals |
| `reviewCount` | Number | ✅ populated in listings |
| `isVerified` | Boolean | ✅ checked in search (verified filter) but ❌ no write endpoint |
| `isActive` | Boolean | ❌ never read/written in controllers |
| `earnings` | Number | ✅ updated in releaseEscrow |
| `skillCredits` | Number | ❌ never read/written in any controller |
| `lastLogin` | Date | ❌ never updated by login controller |
| `createdAt` | Date | ✅ used in admin analytics |

#### `Listing.js`
| Field | Type | Used? |
|-------|------|-------|
| `title` | String, required | ✅ |
| `description` | String, required | ✅ |
| `type` | enum paid/barter/credit | ✅ |
| `pricing.basic/standard/premium` | {price, deliveryTime, description, features} | ✅ |
| `price` | Number (legacy) | ✅ (fallback) |
| `category` | enum | ✅ |
| `tags` | [String] | ✅ in search |
| `owner` | ObjectId ref User | ✅ |
| `skillsOffered` | [String] | ✅ |
| `skillsWanted` | [String] | ✅ |
| `images` | [String] | ✅ (stored but no upload endpoint) |
| `attachments` | [{name,url,size,type}] | ✅ stored, no upload endpoint |
| `status` | enum active/paused/completed/draft | ✅ |
| `isFeatured` | Boolean | ⚠️ Home.jsx calls `/api/listings?featured=true` but `listingController.getListings` has no `featured` query param handling — the param is silently ignored |
| `views` | Number | ✅ |
| `likes` | Number | ❌ never written by any controller |
| `orders` | Number | ❌ never written by any controller |

#### `Deal.js`
| Field | Used? |
|-------|-------|
| `listing`, `buyer`, `seller`, `mode`, `title`, `description` | ✅ |
| `pricingTier`, `amount` | ✅ |
| `barterOffer.{skillsOffered,skillsWanted,description}` | ✅ in barter flow |
| `deliveryTime` | ❌ never set by any controller |
| `startDate`, `dueDate`, `completedAt` | ✅ `startDate`/`completedAt` set; `dueDate` never set |
| `milestones[].{title,description,dueDate,isCompleted,completedAt}` | ⚠️ `isCompleted` and `completedAt` never toggled |
| `deliverables[].{name,description,fileUrl,submittedAt,isApproved,feedback}` | ⚠️ `isApproved`/`feedback` never set |
| `messages` | ❌ Deal has a `messages` array but `createDeal` creates a standalone `Message` doc and links via `deal` field on Message, not via this array |
| `buyerReview`, `sellerReview` | ❌ never written (no review endpoints exist) |
| `dispute.{reason,description,status,resolution,resolvedAt}` | ❌ never read/written (status can be set to `disputed` but no dispute management) |

#### `Message.js`
| Field | Used? |
|-------|-------|
| `conversation` | ✅ |
| `sender`, `recipient` | ✅ |
| `content`, `messageType` | ✅ |
| `attachments` | ✅ (accepted in body, stored; no actual upload) |
| `status` | ✅ set to `read` on mark-read |
| `readAt`, `readBy` | ✅ |
| `replyTo` | ✅ accepted and stored |
| `metadata` | ❌ never written |

#### `Conversation.js`
| Field | Used? |
|-------|-------|
| `participants`, `type`, `deal`, `listing` | ✅ |
| `title` | ✅ set for deal conversations |
| `status` | ✅ (active/archived) |
| `lastMessage`, `lastMessageAt`, `lastMessageBy` | ✅ |
| `unreadCounts` | ✅ |
| `settings.{notifications,autoArchive}` | ❌ never read/written |

#### `Payment.js`
| Field | Used? |
|-------|-------|
| `deal`, `payer`, `payee` | ✅ |
| `amount`, `currency` | ✅ |
| `paymentType` | ❌ always left as default `payment` (refund path never sets it to `refund`) |
| `stripePaymentIntentId`, `stripeRefundId` | ✅ |
| `stripeChargeId` | ❌ never set |
| `escrowStatus`, `escrowReleaseDate`, `escrowReleaseReason` | ✅ |
| `status` | ✅ |
| `commissionAmount`, `commissionRate` | ✅ |
| `description`, `metadata` | ✅ description set; metadata never used |
| `dispute.*` | ❌ never read/written |

#### `Review.js`
- Entire model is **never used** by any controller. No review routes exist. No `POST /api/reviews` endpoint. The `Review` model is imported nowhere in the controllers.
- `Deal.buyerReview` and `Deal.sellerReview` are defined but never populated.

#### `Notification.js`
- Created by `createDeal`, `updateDealStatus`, `submitDeliverable`. **No GET/read route exists** — notifications are written but never retrievable by the frontend.

#### `Transaction.js`
- **Entire model is dead code.** Never imported or used by any controller. Duplicates much of Payment.js functionality.

---

## 2. Frontend Reality

### Router / Navigation

The app uses a **custom `view`-state router** in `App.jsx` (no React Router). Navigation is done by calling `setView(viewName)` from any component.

**Defined views (App.jsx lines 52–166):**

| View Key | Page Component | Auth Required? |
|----------|----------------|---------------|
| `home` | `Home.jsx` | No |
| `login` | `Login.jsx` | No |
| `register` | `Register.jsx` | No |
| `profile` | `Profile.jsx` | Yes |
| `dashboard` | `Dashboard.jsx` | Yes |
| `new` | `NewListing.jsx` | Yes |
| `messages` | `Messages.jsx` | Yes |
| `payment` | `Payment.jsx` | Yes |
| `barter` | `Barter.jsx` | Yes |
| `admin` | `AdminDashboard.jsx` | Yes |

**`setView()` targets found in the codebase:**

| Target | Called from | Has matching view? |
|--------|-------------|-------------------|
| `'home'` | NavBar logo | ✅ |
| `'login'` | NavBar, auth guards, logout redirect | ✅ |
| `'register'` | NavBar | ✅ |
| `'barter'` | NavBar | ✅ |
| `'new'` | NavBar, Dashboard | ✅ |
| `'messages'` | NavBar | ✅ |
| `'dashboard'` | NavBar user menu, Dashboard | ✅ |
| `'profile'` | NavBar user menu | ✅ |
| `'admin'` | NavBar user menu (only if `user.role === 'admin'`) | ✅ (but admin panel broken — see §1) |
| `'payment'` | App.jsx line 120 (renders `<Payment dealId={window.dealId}>`) | ✅ but `window.dealId` is never set anywhere in the codebase — **Payment page will always render "Deal not found"** |

**Dead-link buttons in NavBar.jsx (never call `setView`):**
- "Reviews" button (line 131) — no action
- "Saved" button (line 134) — no action  
- "Settings" button (line 138) — no action
- "Alerts" bell button (line 87, 241) — no action

**Dead-link buttons in Home.jsx:**
- "Start Earning Today" hero button (line 117) — no action
- "Browse Services" hero button (line 121) — no action
- "View All Featured" button (line 284) — no action
- "View Details" on listing cards (lines 351, 454) — no action
- "Save Search" button (line 374) — no action
- "View All" button (line 377) — no action
- "Clear Filters" button (line 481) — no action
- "Start Your Journey" CTA button (line 499) — no action
- "Learn More" CTA button (line 503) — no action

---

### Pages / Components

#### `Login.jsx`
- **Renders:** Minimal unstyled form (class `"form"`) with email and password inputs. Default values pre-filled with `test@example.com` / `password123`.
- **User actions:** Submit login.
- **API calls:**
  - `POST /api/auth/login` — **MATCHED** ✅
- On success: calls `onLogin(token)` which sets token in App state and localStorage.
- On failure: shows error message.

#### `Register.jsx`
- **Renders:** Minimal unstyled form with name, email, password.
- **User actions:** Submit registration.
- **API calls:**
  - `POST /api/auth/register` — **MATCHED** ✅
- On success: calls `onRegister(token)`.

#### `NavBar.jsx`
- **Renders:** Navbar with logo, search bar (desktop + mobile), nav buttons (Barter, Post Project, Messages, Bell, user menu or Login/Get Started). Mobile hamburger menu.
- **User actions:** Navigate to barter/new/messages/dashboard/profile/admin; search (form submit); logout.
- **API calls:** None.
- **Search:** `handleSearch` only `console.log`s the query — **no API call is made** (line 12, `// TODO: Implement search functionality`).
- **Notification badge:** Hardcoded `3` on messages icon, `2` on bell icon — never dynamic.
- **"Level 5 Pro" label:** Hardcoded string (line 103) — not from user data.

#### `Home.jsx`
- **Renders:** Hero section with stats (all hardcoded), search bar with category/type filters, category quick-filter buttons, featured listings section, all listings grid, CTA section.
- **User actions:** Search (form submit), category filter, type filter, clear search.
- **API calls:**
  - `GET /api/listings` (with query params `q`, `category`, `type`) — **MATCHED** ✅
  - `GET /api/listings?featured=true` — **MATCHED** (route exists) but **`featured` param is silently ignored** by `listingController.getListings` — always returns unfiltered results ⚠️
- **Data shape mismatch:** `load()` calls `setItems(data)` but `getListings` returns `{ listings, pagination }` — `items` will be the entire object, not the array. Listing cards will render nothing (map over undefined).

#### `Dashboard.jsx`
- **Renders:** Tab-based dashboard with Overview, My Listings, Projects, Analytics tabs. Stats cards for earnings, active projects, etc.
- **User actions:** Switch tabs, navigate to new listing, view listing/deal details (buttons present but no action on click).
- **API calls:**
  - `GET /api/users/dashboard/stats` — **BROKEN** ❌ (no such route; endpoint doesn't exist in backend)
  - `GET /api/users/listings?limit=5` — **BROKEN** ❌ (no `/api/users/listings` route; correct route is `/api/listings/user/my-listings`)
  - `GET /api/users/deals?limit=5` — **BROKEN** ❌ (no `/api/users/deals` route; correct route is `/api/deals/me`)

#### `Profile.jsx`
- **Renders:** Profile view/edit with name, bio, location, website, skills list, portfolio items.
- **User actions:** Toggle edit mode, save profile, add/remove skills.
- **API calls:**
  - `GET /api/users/profile` — **BROKEN** ❌ (no such route; no `/api/users` router exists)
  - `PUT /api/users/profile` — **BROKEN** ❌ (same)

#### `Messages.jsx`
- **Renders:** Two-column messaging UI with conversation list and message thread. Search conversations, send messages, archive.
- **User actions:** Select conversation, send message, search conversations, archive conversation.
- **API calls:**
  - `GET /api/messages/conversations` — **MATCHED** ✅
  - `GET /api/messages/conversation/:id/messages` — **MATCHED** ✅
  - `POST /api/messages/conversation/:id/messages` — **MATCHED** ✅ (but controller has param/body mismatch bug; see §1)
  - `PATCH /api/messages/conversation/:id/read` — **MATCHED** ✅ (archive call likely exists)

#### `NewListing.jsx`
- **Renders:** 3-step wizard: (1) Basic info + skills, (2) Pricing tiers + images, (3) Preview/submit.
- **User actions:** Fill form across 3 steps, add/remove skills/tags, preview listing, submit.
- **API calls:**
  - `POST /api/listings` — **MATCHED** ✅

#### `Payment.jsx`
- **Renders:** Payment flow UI: deal summary, pricing breakdown, pay button. Steps: details → processing → success/error.
- **User actions:** Initiate payment, confirm payment.
- **API calls:**
  - `GET /api/deals/:dealId` — **MATCHED** ✅
  - `POST /api/payments/create-intent` — **MATCHED** ✅
  - `POST /api/payments/confirm` — **MATCHED** ✅
- **Critical blocker:** The page requires `window.dealId` (App.jsx line 120) which is never set anywhere — page shows "Deal not found" permanently.
- **No Stripe Elements:** The UI shows a payment form UI but does not integrate Stripe.js or `@stripe/react-stripe-js`. The `clientSecret` is fetched but never passed to Stripe Elements — actual card entry is impossible.

#### `Barter.jsx`
- **Renders:** Skill barter marketplace with match listing, category filter, proposal modal.
- **User actions:** Filter by category, search (UI only), open/submit proposal modal, add/remove skills to proposal.
- **API calls:**
  - `GET /api/barter/matches?category=...` — **MATCHED** ✅
  - `GET /api/barter/skills/categories` — **MATCHED** ✅
  - `GET /api/barter/skills/popular` — **MATCHED** ✅
  - `POST /api/barter/proposal` — **MATCHED** ✅

#### `AdminDashboard.jsx`
- **Renders:** Tabbed admin panel with dashboard stats, user management, listing management, deal management, payment management, analytics.
- **User actions:** Switch tabs, update user role/status, delete users, view listings/deals/payments.
- **API calls:**
  - `GET /api/admin/dashboard` — **MATCHED** ✅ (but `isAdmin` always returns 403)
  - `GET /api/admin/users` — **MATCHED** ✅ (same)
  - `PUT /api/admin/users/:userId` — **MATCHED** ✅ (same)
  - `DELETE /api/admin/users/:userId` — **MATCHED** ✅ (same)
  - `GET /api/admin/listings` — **MATCHED** ✅ (same)
  - `GET /api/admin/deals` — **MATCHED** ✅ (same)
  - `GET /api/admin/payments` — **MATCHED** ✅ (same)
  - `GET /api/admin/analytics?period=30d` — **MATCHED** ✅ (same)

---

## 3. Core User Flow Status

| Step | Status | Reason |
|------|--------|--------|
| **Register** | PARTIALLY WORKING | Form works; `POST /api/auth/register` is functional. However `role` field not included in registration form — all users default to `"both"`. Token returned but `fetchUserData` in App.jsx sets a hardcoded mock user instead of calling `/api/auth/me`. |
| **Login** | PARTIALLY WORKING | Form works; `POST /api/auth/login` is functional. But `fetchUserData` (App.jsx line 29–46) always sets a mock hardcoded user object instead of using the API — real user data (especially `role`) never populates. |
| **Browse/Search listings** | PARTIALLY WORKING | `GET /api/listings` works but `Home.jsx` passes the entire response object `{ listings, pagination }` to `setItems()` instead of `data.listings` — the listing cards render nothing. Search triggers the correct API call but filters show a UI-only price range selector that is never sent to the backend. |
| **View listing detail** | MISSING UI | No listing detail page exists. "View Details" buttons on listing cards have no `onClick` handler. `GET /api/listings/:id` exists and works on the backend. |
| **Propose a barter/deal** | PARTIALLY WORKING | Barter page calls correct backend endpoints and the proposal modal submits to `POST /api/barter/proposal` (which creates a Deal). However `POST /api/deals` (the general deal creation) is also functional. No UI exists for non-barter deal proposals from a listing card. |
| **Owner accepts/rejects** | MISSING UI | `PUT /api/deals/:id` with status transitions works on the backend. No frontend UI to accept/reject deals — Dashboard loads from broken endpoints (`/api/users/deals`) and the Deal detail view doesn't exist. |
| **Messaging between parties** | PARTIALLY WORKING | Backend messaging system is fully implemented. Frontend Messages page calls correct endpoints. Critical bug: `sendMessage` controller uses `req.body.conversationId` instead of `req.params.conversationId`, so sending messages always fails. |
| **Mark deal complete** | MISSING UI | `PUT /api/deals/:id` with `{ status: 'completed' }` works. No UI to trigger it. |
| **Leave a review** | MISSING BACKEND | `Review` model exists but no routes, no controller functions, no frontend UI. Completely unimplemented. |
| **Payment (cash difference)** | BROKEN | Backend payment routes exist but: (1) `window.dealId` is never set so Payment page always shows "Deal not found"; (2) No Stripe.js integration — `clientSecret` is fetched but never used with Stripe Elements; (3) `STRIPE_SECRET_KEY` not in `.env` — all Stripe calls will throw. |

---

## 4. Environment & Config

### Backend Environment Variables

| Variable | Refs in code | In backend `.env`? | Has safe fallback? | Notes |
|----------|-------------|-------------------|-------------------|-------|
| `MONGODB_URI` | `server.js:33` | ✅ Yes (Atlas URI with credentials) | ❌ No fallback — `connectDB(undefined)` calls `mongoose.connect(undefined)` → process exits | Credentials are hardcoded in the committed `.env` file — **a security exposure** |
| `PORT` | `server.js:31` | ✅ Yes (`5000`) | ✅ Yes (`|| 5000`) | Safe |
| `JWT_SECRET` | `auth.js:8`, `authController.js:13,29` | ✅ Yes (`mySuperSecretKey123456789`) | ✅ Yes (`|| 'fallback-secret'`) | Committed to repo — **security exposure**; fallback means app "works" but with a known secret |
| `CLIENT_URL` | `server.js:12` | ✅ Yes | ✅ Yes (`|| 'http://localhost:5173'`) | Safe |
| `STRIPE_SECRET_KEY` | `paymentController.js:1` | ❌ Missing from `.env` | ❌ No fallback — `stripe(undefined)` will silently init but every Stripe API call throws | Backend starts but all payment routes fail at runtime |
| `STRIPE_WEBHOOK_SECRET` | `paymentController.js:302` | ❌ Missing from `.env` | ❌ No fallback — webhook signature check throws | Webhook endpoint is non-functional |
| `NODE_ENV` | `errorHandler.js:57` | ❌ Not in `.env` | ✅ Conditional only — no crash | Stack traces hidden in prod |

### Frontend Environment Variables

| Variable | Refs in code | In frontend `.env.example`? | Notes |
|----------|-------------|----------------------------|-------|
| `VITE_API_BASE` | `lib/api.js:1` | ✅ Yes | Falls back to `'http://localhost:5000'` — safe |

### Hardcoded Values

- **MongoDB credentials committed in `.env`** (`backend/.env` line 1): Atlas URI with plaintext username `barath141223` and password `barath1412`. This file is likely not gitignored (it's committed — only 1 commit).
- **JWT secret committed in `.env`** (`backend/.env` line 3): `mySuperSecretKey123456789`. Anyone who clones the repo can forge valid JWTs.
- **Backend `.env.example` is missing** — `README.md` documents it but `backend/.env.example` does not exist in the repo.
- **Hardcoded review counts in UI:** `4.9 (127 reviews)` hardcoded in `Home.jsx` lines 335, 438 — not from real data.
- **Hardcoded notification badges:** `3` messages, `2` alerts hardcoded in `NavBar.jsx` lines 84, 89.
- **Mock user in `App.jsx:33–43`:** `fetchUserData()` never calls the API; always sets `{ name: 'Test User', email: 'test@example.com', id: '1', role: 'admin', ... }`. This means every logged-in session acts as "admin" in the UI but the real backend role check fails separately.

---

## 5. Known Gaps vs README

| README Claim | Actual Finding |
|-------------|----------------|
| "Comprehensive user profiles with portfolio management" | No `PUT /api/users/profile` route exists. Profile page calls `/api/users/profile` which returns 404. Portfolio is defined in the schema but has no write API. |
| "User dashboards with analytics" | Dashboard page calls three non-existent endpoints (`/api/users/dashboard/stats`, `/api/users/listings`, `/api/users/deals`) — the page always fails to load data. |
| "Stripe integration for secure payments" | Stripe library is wired in; routes exist; but `STRIPE_SECRET_KEY` is not in `.env`, Payment page is unreachable (`window.dealId` never set), and no Stripe.js (card UI) is integrated. Payments are non-functional end-to-end. |
| "Escrow system for fund protection" | `escrowStatus` fields exist and `releaseEscrow` updates the DB field. But no actual Stripe transfer is made (comment in code: "In a real implementation..."). Escrow is a ledger fiction. |
| "Real-time messaging between users" | REST messaging API is implemented. No Socket.io or WebSocket — messaging requires polling or manual refresh. README says "Socket.io (ready for implementation)" — it is not started. |
| "Admin Panel" listed under "⏳ Pending Implementation" | Admin routes + controller are fully coded, but `isAdmin` middleware always returns 403 (role not in JWT), so the panel is inaccessible despite the code existing. |
| "Refund and dispute handling" | Refund route calls Stripe API (functional if key is set). Dispute: `status: 'disputed'` can be set on a deal but there are no dispute management routes, no dispute read endpoint, no admin dispute resolution. |
| "File attachments and image uploads" | `images` and `attachments` arrays are in the schema and the frontend form sends them, but there is no file upload endpoint (no Multer middleware, no Cloudinary integration). Fields accept URLs as strings only. |
| "Advanced search and filtering" | Search/listings endpoints exist and do filter. Frontend has category/type filters wired. `featured=true` filter is silently ignored. Price range UI exists but never sent to backend. Listing card data shape mismatch means no cards render. |
| "Skills management and verification system" | Skills stored in User model. No verification system (no `isVerified` write path, no admin verification endpoint). |
| "Axios for API calls" | Frontend uses plain `fetch` via `lib/api.js` — Axios is not imported anywhere in the codebase. |
| "React Router for navigation" | App uses custom `view`-state switching — React Router is not used. |
| "`GET /api/auth/profile`" listed in README API docs | Actual endpoint is `GET /api/auth/me`. |
| "`GET /api/deals`" listed in README API docs | Actual endpoint is `GET /api/deals/me`. |

---

## 6. Top 10 Blockers

| Rank | Problem | Files Involved |
|------|---------|---------------|
| 1 | **`fetchUserData` always sets a mock user** — real user data (including `role`) never populates from the API; every authenticated session runs as the hardcoded test user. | `frontend/src/App.jsx` lines 29–46 |
| 2 | **Dashboard calls three non-existent `/api/users/*` endpoints** — Dashboard page always throws on load, making the entire user workspace inaccessible. | `frontend/src/pages/Dashboard.jsx` lines 44–47 |
| 3 | **Profile page calls non-existent `/api/users/profile`** — Profile is permanently blank/error; no user profile management is possible. | `frontend/src/pages/Profile.jsx` lines 26–50; no `userRoutes.js` exists |
| 4 | **`isAdmin` always returns 403** — JWT only encodes `{ id, email }`, never `role`, so admin middleware always blocks. The entire admin panel is inaccessible. | `backend/src/controllers/adminController.js` lines 8–13; `backend/src/controllers/authController.js` lines 13, 29 |
| 5 | **`Home.jsx` data shape mismatch** — `setItems(data)` receives `{ listings, pagination }` not the array; listing grid always renders nothing even when DB has data. | `frontend/src/pages/Home.jsx` lines 27–28 |
| 6 | **`sendMessage` controller uses `req.body.conversationId` instead of `req.params.conversationId`** — all send-message calls fail with a Mongoose CastError/undefined. | `backend/src/controllers/messageController.js` lines 141, 145 |
| 7 | **Payment page requires `window.dealId` which is never set** — Payment page always renders "Deal not found". No Stripe.js card UI exists. `STRIPE_SECRET_KEY` missing from `.env`. | `frontend/src/App.jsx` line 120; `frontend/src/pages/Payment.jsx`; `backend/.env` |
| 8 | **`/api/listings/user/my-listings` route order bug** — Express matches `user` as `:id` param so this protected route is unreachable; returns CastError. | `backend/src/routes/listingRoutes.js` lines 7 and 13 |
| 9 | **No review system** — Review model defined; Deal schema references reviews; but zero routes, zero controller functions, zero frontend UI exist for leaving or viewing reviews. Core barter trust mechanism is absent. | `backend/src/models/Review.js` (exists but unused); no reviewRoutes.js |
| 10 | **MongoDB credentials and JWT secret committed in `.env`** — the `.env` file is in the repo with a live Atlas connection string and a weak JWT secret, presenting an immediate security and data-exposure risk. | `backend/.env` lines 1, 3 |
