# Project State Audit (AUDIT.md)

This document maps out the absolute reality of the current state of the backend and frontend codebases. No assumptions are made; every detail is sourced directly from code files.

---

## 1. Backend Routes Listing

The backend API is listening on port `5000` (or `process.env.PORT`). The routes are prefix-registered in [server.js](file:///backend/src/server.js).

### Auth Routes (`/api/auth`)
Defined in [authRoutes.js](file:///backend/src/routes/authRoutes.js) and handled in [authController.js](file:///backend/src/controllers/authController.js):
- **POST** `/api/auth/register`
  - **Controller:** `register`
  - **Auth Middleware:** No
  - **Function:** Hashes password and creates user. Returns signed JWT token + user details `{ id, name, email }`.
- **POST** `/api/auth/login`
  - **Controller:** `login`
  - **Auth Middleware:** No
  - **Function:** Verifies email and passwordHash. Returns JWT + user details `{ id, name, email }`.
- **GET** `/api/auth/me`
  - **Controller:** `me`
  - **Auth Middleware:** **Yes**
  - **Function:** Looks up authenticated user by ID (from decoded JWT) and returns full user details excluding `passwordHash`.

### Listing Routes (`/api/listings`)
Defined in [listingRoutes.js](file:///backend/src/routes/listingRoutes.js) and handled in [listingController.js](file:///backend/src/controllers/listingController.js):
- **GET** `/api/listings/`
  - **Controller:** `getListings`
  - **Auth Middleware:** No
  - **Function:** Retrieves listings filtering by category, type, price, and skillsOffered with pagination.
- **GET** `/api/listings/:id`
  - **Controller:** `getListing`
  - **Auth Middleware:** No
  - **Function:** Gets a listing by ID, increments the view count by 1, and retrieves up to 4 related listings.
- **POST** `/api/listings/`
  - **Controller:** `createListing`
  - **Auth Middleware:** **Yes**
  - **Function:** Creates a new listing for the authenticated user.
- **PUT** `/api/listings/:id`
  - **Controller:** `updateListing`
  - **Auth Middleware:** **Yes**
  - **Function:** Updates a listing if the authenticated user is the owner.
- **DELETE** `/api/listings/:id`
  - **Controller:** `deleteListing`
  - **Auth Middleware:** **Yes**
  - **Function:** Deletes a listing if the authenticated user is the owner.
- **GET** `/api/listings/user/my-listings`
  - **Controller:** `getUserListings`
  - **Auth Middleware:** **Yes**
  - **Function:** Retrieves lists owned by the authenticated user.
  - *Note: This route is defined after `GET /api/listings/:id`, causing an Express route precedence bug (Express matches "user" as an ID cast error).*
- **PATCH** `/api/listings/:id/toggle-status`
  - **Controller:** `toggleListingStatus`
  - **Auth Middleware:** **Yes**
  - **Function:** Toggles status between `'active'` and `'paused'`.

### Deal Routes (`/api/deals`)
Defined in [dealRoutes.js](file:///backend/src/routes/dealRoutes.js) and handled in [dealController.js](file:///backend/src/controllers/dealController.js):
- **POST** `/api/deals/`
  - **Controller:** `createDeal`
  - **Auth Middleware:** **Yes**
  - **Function:** Proposes a deal on a listing. Creates seller notification & initial message.
- **GET** `/api/deals/me`
  - **Controller:** `getUserDeals`
  - **Auth Middleware:** **Yes**
  - **Function:** Fetches all deals where the user is buyer or seller.
- **GET** `/api/deals/:id`
  - **Controller:** `getDeal`
  - **Auth Middleware:** **Yes**
  - **Function:** Gets single deal details + associated message history.
- **PUT** `/api/deals/:id`
  - **Controller:** `updateDealStatus`
  - **Auth Middleware:** **Yes**
  - **Function:** Transitions deal state (e.g. pending -> accepted). Creates notification for counterpart.
- **POST** `/api/deals/:id/milestones`
  - **Controller:** `addMilestone`
  - **Auth Middleware:** **Yes**
  - **Function:** Appends a milestone to the deal (seller only).
- **POST** `/api/deals/:id/deliverables`
  - **Controller:** `submitDeliverable`
  - **Auth Middleware:** **Yes**
  - **Function:** Submits work deliverables for the deal (seller only).

### Barter Routes (`/api/barter`)
Defined in [barterRoutes.js](file:///backend/src/routes/barterRoutes.js) and handled in [barterController.js](file:///backend/src/controllers/barterController.js). All routes apply authentication:
- **GET** `/api/barter/matches`
  - **Controller:** `findMatches`
  - **Auth Middleware:** **Yes**
  - **Function:** Finds matching barter listings by checking user's wanted/offered skills against other users' listings.
- **POST** `/api/barter/proposal`
  - **Controller:** `createProposal`
  - **Auth Middleware:** **Yes**
  - **Function:** Submits a barter deal proposal.
- **GET** `/api/barter/skills/categories`
  - **Controller:** `getSkillCategories`
  - **Auth Middleware:** **Yes**
  - **Function:** Returns a static array of categories and skills.
- **GET** `/api/barter/skills/popular`
  - **Controller:** `getPopularSkills`
  - **Auth Middleware:** **Yes**
  - **Function:** Aggregates database active listings to return top 50 popular skills.

### Message Routes (`/api/messages`)
Defined in [messageRoutes.js](file:///backend/src/routes/messageRoutes.js) and handled in [messageController.js](file:///backend/src/controllers/messageController.js). All routes apply authentication:
- **POST** `/api/messages/conversation`
  - **Controller:** `getOrCreateConversation`
  - **Auth Middleware:** **Yes**
  - **Function:** Fetches or initializes a direct or deal-based conversation thread.
- **GET** `/api/messages/conversations`
  - **Controller:** `getConversations`
  - **Auth Middleware:** **Yes**
  - **Function:** Retrieves a user's active conversations.
- **PATCH** `/api/messages/conversation/:conversationId/archive`
  - **Controller:** `archiveConversation`
  - **Auth Middleware:** **Yes**
  - **Function:** Archives a conversation.
- **GET** `/api/messages/conversation/:conversationId/messages`
  - **Controller:** `getMessages`
  - **Auth Middleware:** **Yes**
  - **Function:** Returns conversation message history and marks them as read.
- **POST** `/api/messages/conversation/:conversationId/messages`
  - **Controller:** `sendMessage`
  - **Auth Middleware:** **Yes**
  - **Function:** Sends a new message in the conversation.
- **PATCH** `/api/messages/conversation/:conversationId/read`
  - **Controller:** `markAsRead`
  - **Auth Middleware:** **Yes**
  - **Function:** Explicitly marks conversation messages as read.
- **DELETE** `/api/messages/message/:messageId`
  - **Controller:** `deleteMessage`
  - **Auth Middleware:** **Yes**
  - **Function:** Deletes a specific message (sender only).
- **GET** `/api/messages/unread-count`
  - **Controller:** `getUnreadCount`
  - **Auth Middleware:** **Yes**
  - **Function:** Sums all unread messages.

### Payment Routes (`/api/payments`)
Defined in [paymentRoutes.js](file:///backend/src/routes/paymentRoutes.js) and handled in [paymentController.js](file:///backend/src/controllers/paymentController.js):
- **POST** `/api/payments/webhook`
  - **Controller:** `handleWebhook`
  - **Auth Middleware:** No
  - **Function:** Receives and verifies Stripe webhook alerts.
- **POST** `/api/payments/create-intent`
  - **Controller:** `createPaymentIntent`
  - **Auth Middleware:** **Yes**
  - **Function:** Creates Stripe PaymentIntent and database Payment instance.
- **POST** `/api/payments/confirm`
  - **Controller:** `confirmPayment`
  - **Auth Middleware:** **Yes**
  - **Function:** Verifies with Stripe that payment succeeded and updates deal status to 'accepted'.
- **POST** `/api/payments/release-escrow`
  - **Controller:** `releaseEscrow`
  - **Auth Middleware:** **Yes**
  - **Function:** Updates payment status to 'released' and increases seller earnings balance.
- **POST** `/api/payments/refund`
  - **Controller:** `requestRefund`
  - **Auth Middleware:** **Yes**
  - **Function:** Issues a Stripe Refund and cancels the deal.
- **GET** `/api/payments/history`
  - **Controller:** `getPaymentHistory`
  - **Auth Middleware:** **Yes**
  - **Function:** Retrieves a user's transaction/payment log.
- **GET** `/api/payments/:paymentId`
  - **Controller:** `getPaymentDetails`
  - **Auth Middleware:** **Yes**
  - **Function:** Fetches detailed ledger item for a payment.

### Search Routes (`/api/search`)
Defined in [searchRoutes.js](file:///backend/src/routes/searchRoutes.js) and handled in [searchController.js](file:///backend/src/controllers/searchController.js):
- **GET** `/api/search/trending`
  - **Controller:** `getTrendingSearches`
  - **Auth Middleware:** No
  - **Function:** Returns trending tags, skills, and categories.
- **GET** `/api/search/suggestions`
  - **Controller:** `getSearchSuggestions`
  - **Auth Middleware:** No
  - **Function:** Auto-suggests matches by title/skill/tag.
- **GET** `/api/search/`
  - **Controller:** `searchListings`
  - **Auth Middleware:** No
  - **Function:** Aggregates listings with search matching and recommendation fallback.

### Admin Routes (`/api/admin`)
Defined in [adminRoutes.js](file:///backend/src/routes/adminRoutes.js) and handled in [adminController.js](file:///backend/src/controllers/adminController.js). All routes apply authentication and `isAdmin` check:
- **GET** `/api/admin/dashboard` - dashboard stats
- **GET** `/api/admin/users` - retrieve all users
- **PUT** `/api/admin/users/:userId` - update user
- **DELETE** `/api/admin/users/:userId` - delete user
- **GET** `/api/admin/listings` - list gigs
- **PUT** `/api/admin/listings/:listingId` - update gig
- **DELETE** `/api/admin/listings/:listingId` - delete gig
- **GET** `/api/admin/deals` - list deals
- **PUT** `/api/admin/deals/:dealId` - update deal
- **GET** `/api/admin/payments` - list payments
- **PUT** `/api/admin/payments/:paymentId` - update payment ledger
- **GET** `/api/admin/analytics` - time-series platform activity charts

---

## 2. Frontend API Calls Cross-Check

All frontend API calls utilize the `api(path, options)` wrapper in [api.js](file:///frontend/src/lib/api.js).

### Frontend Pages Making Requests
- **`Login.jsx`**
  - `POST` `/api/auth/login` → **MATCHED** ✅
- **`Register.jsx`**
  - `POST` `/api/auth/register` → **MATCHED** ✅
- **`Home.jsx`**
  - `GET` `/api/listings` → **MATCHED** ✅
  - `GET` `/api/listings?featured=true` → **MATCHED** ✅ (Route exists, but controller ignores the `featured` query parameter).
- **`Dashboard.jsx`**
  - `GET` `/api/users/dashboard/stats` → **BROKEN** ❌ (No `/api/users/*` router exists on backend).
  - `GET` `/api/users/listings?limit=5` → **BROKEN** ❌ (No such route on backend; target should be `/api/listings/user/my-listings`).
  - `GET` `/api/users/deals?limit=5` → **BROKEN** ❌ (No such route on backend; target should be `/api/deals/me`).
- **`Profile.jsx`**
  - `GET` `/api/users/profile` → **BROKEN** ❌ (No `/api/users/*` router exists on backend).
  - `PUT` `/api/users/profile` → **BROKEN** ❌ (No `/api/users/*` router exists on backend).
- **`Messages.jsx`**
  - `GET` `/api/messages/conversations` → **MATCHED** ✅
  - `GET` `/api/messages/conversation/:id/messages` → **MATCHED** ✅
  - `POST` `/api/messages/conversation/:id/messages` → **MATCHED** ✅ (But backend controller uses `req.body.conversationId` instead of `req.params.conversationId`, causing it to fail).
- **`NewListing.jsx`**
  - `POST` `/api/listings` → **MATCHED** ✅
- **`Payment.jsx`**
  - `GET` `/api/deals/:dealId` → **MATCHED** ✅
  - `POST` `/api/payments/create-intent` → **MATCHED** ✅
  - `POST` `/api/payments/confirm` → **MATCHED** ✅
- **`Barter.jsx`**
  - `GET` `/api/barter/matches?category=...` → **MATCHED** ✅
  - `GET` `/api/barter/skills/categories` → **MATCHED** ✅
  - `GET` `/api/barter/skills/popular` → **MATCHED** ✅
  - `POST` `/api/barter/proposal` → **MATCHED** ✅
- **`AdminDashboard.jsx`**
  - `GET` `/api/admin/dashboard` → **MATCHED** ✅
  - `GET` `/api/admin/users` → **MATCHED** ✅
  - `PUT` `/api/admin/users/:userId` → **MATCHED** ✅
  - `DELETE /api/admin/users/:userId` → **MATCHED** ✅
  - `GET /api/admin/listings` → **MATCHED** ✅
  - `GET /api/admin/deals` → **MATCHED** ✅
  - `GET /api/admin/payments` → **MATCHED** ✅
  - `GET /api/admin/analytics?period=30d` → **MATCHED** ✅

---

## 3. Registered Frontend Views and Dead Navigation Links

The application uses state-based views inside `App.jsx` instead of React Router paths. 

### Views Defined in `App.jsx`
- `home`
- `login`
- `register`
- `profile`
- `dashboard`
- `new`
- `messages`
- `payment`
- `barter`
- `admin`

### Navigation Targets & Dead Links
There are **no `<Link>` or `navigate()` target dead links** in the codebase because React Router is not utilized for routing (there are no usages of router imports).

However, there are state navigation mismatches and dead UI triggers:
1. **Unreachable view (`payment`):** No component or page in the system calls `setView('payment')`. The payment view can only be rendered if `view` is manually initialized or if `window.dealId` is set, but no trigger transitions the user to this screen.
2. **Dead UI Buttons (no navigation or event handler attached):**
   - **`NavBar.jsx`:** "Reviews" (line 131), "Saved" (line 134), "Settings" (line 138), "Alerts" bell (line 87).
   - **`Home.jsx`:** "Start Earning Today" (line 117), "Browse Services" (line 121), "View All Featured" (line 284), "View Details" (line 351 & 454), "Save Search" (line 374), "View All" (line 377), "Clear Filters" (line 481), "Start Your Journey" (line 499), "Learn More" (line 503).
   - **`Dashboard.jsx`:** "View Profile" (line 106).

---

## 4. Mongoose Model Fields Analysis

The Mongoose models are located in [backend/src/models](file:///backend/src/models). Several fields defined in schemas are dead code (never read or written by any route/controller).

### `User.js`
- `location` — ❌ Never read/written. (Edits in `Profile.jsx` send it, but backend `/api/users/profile` is a 404).
- `website` — ❌ Never read/written.
- `portfolio` — ❌ Never written (can be populated in Listing details, but no profile update route edits this array).
- `isActive` — ❌ Never read/written.
- `skillCredits` — ❌ Never read/written.
- `lastLogin` — ❌ Never written (login route does not update this field).

### `Listing.js`
- `likes` — ❌ Never written/modified.
- `orders` — ❌ Never written/modified.

### `Deal.js`
- `deliveryTime` — ❌ Never written/read.
- `dueDate` — ❌ Never written.
- `milestones[].isCompleted` & `completedAt` — ❌ Never modified.
- `deliverables[].isApproved` & `feedback` — ❌ Never updated.
- `messages` — ❌ Unused (messages are queried separately by message thread, not stored as array references).
- `buyerReview` & `sellerReview` — ❌ Never populated (Review system is missing).
- `dispute` — ❌ Never updated/used.

### `Message.js`
- `metadata` — ❌ Never written.

### `Conversation.js`
- `settings.notifications` — ❌ Never read/written.
- `settings.autoArchive` — ❌ Never read/written.

### `Payment.js`
- `paymentType` — ❌ Never updated (stays default `'payment'`).
- `stripeChargeId` — ❌ Never set.
- `dispute` — ❌ Never used.

### `Review.js`
- ❌ **Entire model is unused.** There is no review controller, no routes, and no references in controllers.

### `Transaction.js`
- ❌ **Entire model is unused.** The application uses `Payment` instead.

### `Notification.js`
- ⚠️ Written to DB by deal actions, but never queried or sent to client (no GET route exists).

---

## 5. Runtime Blockers

### 1. Missing / Incorrect Environment Variables
- **`STRIPE_SECRET_KEY`**: Sourced at the top level of [paymentController.js](file:///backend/src/controllers/paymentController.js#L1). If missing or invalid, the backend will crash on start or on first payment request.
- **`STRIPE_WEBHOOK_SECRET`**: Required for webhook events verification; will throw signature verification errors if missing.
- **`VITE_API_URL` / `VITE_API_BASE` inconsistency**: Frontend calls base via `VITE_API_BASE` in [api.js](file:///frontend/src/lib/api.js) but the backend uses `CLIENT_URL`.

### 2. Hardcoded Localhost URLs & Configs
- **CORS Config**: `CLIENT_URL` defaults to `http://localhost:5173`.
- **API Base**: Frontend falls back to hardcoded `http://localhost:5000`.
- **Committed credentials in `.env`**: Backend `.env` is committed with a live Mongo Atlas connection string (`mongodb+srv://...`) and plain credentials.

### 3. Missing Error Handling on API Calls
- **Generic Fetch Errors**: The fetch wrapper in `api.js` catches non-ok responses but network disconnection (TypeError) propagates unhandled.
- **Console-Only Failure Handling**: `Dashboard.jsx`, `Profile.jsx`, `Home.jsx`, and `Messages.jsx` catch fetch errors but print them only to `console.error`. The UI loading spinner keeps spinning indefinitely or components freeze without showing user-facing error dialogs or crash alerts.
