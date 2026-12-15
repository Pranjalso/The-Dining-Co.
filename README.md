# The Dining Co. — Digital QR Menu & Cafe Management Platform

**The Dining Co.** is a full-stack contactless QR dining, ordering, and kitchen management platform built for cafes and restaurants. Customers scan a table QR code to browse an interactive digital menu, customize dishes, place orders, and pay via UPI or Cash at Counter, while cafe owners manage orders, menus, offers, and analytics in real time.

---

## Live Demonstration
- **Customer Digital Menu (Demo Cafe)**: [https://the-dining-co.vercel.app/demo/menu?table=1](https://the-dining-co.vercel.app/demo/menu?table=1)
- **Cafe Admin Portal (Demo Cafe)**: [https://the-dining-co.vercel.app/demo/adminlogin](https://the-dining-co.vercel.app/demo/adminlogin)
  - **Username**: `demo`
  - **Password**: `Demo@123`

---

## Problem Statement
Small and mid-sized cafes often rely on printed menus and manual order-taking, which leads to:
- Delayed order taking during rush hours and missed items.
- Repeated printing costs whenever prices or items change.
- High third-party aggregator commissions (20–30%).

**The Dining Co.** solves this by giving every cafe its own multi-tenant digital menu, table-level QR ordering, live kitchen order board, and direct 0%-commission payments.

---

## Features & Functionality

### Customer Workflow
- **QR Table Ordering**: Scan table QR (`/[cafeSlug]/menu?table=X`) to load the cafe's themed menu.
- **Category & Item Customization**: Sorted categories, search, and dish modifier groups (e.g., milk choice, spice level, add-ons).
- **Cart & Checkout**: Real-time cart persistence, promo code / offer application, and table number binding.
- **Payment Options**: Pay Online (UPI app redirect / table QR) or Cash at Counter.
- **Order Confirmation & Rating**: Live order status, total amount summary, and customer feedback/rating submission.

### Cafe Owner / Admin Portal
- **Live New Orders Board**: Real-time polling with audio chime and sidebar badge notifications.
- **Order Lifecycle Management**: Update order status (`pending` → `preparing` → `ready` → `served` / `cancelled`). Cancelled orders are automatically excluded from revenue stats.
- **Menu & Category Management**: Add, edit, toggle availability, and upload dish images via Cloudinary.
- **Promotional Offers**: Create and toggle active/inactive offers.
- **Theme & Settings**: Switch between `warm-beige`, `red-black`, and `light-green-creme` themes, configure tax rates, tables, and UPI details.

---

## Technologies Used
- **Frontend**: React.js, Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion, SWR
- **Backend**: Node.js, Next.js API Route Handlers (REST APIs), Zod validation, JWT + HTTP-only cookies, `bcryptjs`
- **Database**: MongoDB Atlas with Mongoose ODM
- **Media Storage**: Cloudinary

---

## Application Architecture
```text
The-Dining-Co./
├── app/
│   ├── [menupages]/
│   │   ├── menu/                  # Customer menu, checkout, payment & order confirmation
│   │   ├── admin/                 # Cafe owner dashboard, new orders, menu, offers, settings
│   │   └── adminlogin/            # Cafe admin authentication
│   ├── api/
│   │   ├── auth/                  # Login, logout, refresh, password reset
│   │   ├── cafes/                 # Public & authenticated cafe settings
│   │   ├── menu/                  # Menu items & categories CRUD
│   │   ├── offers/                # Promotional offers CRUD
│   │   ├── orders/                # Order creation, status updates, stats & table tabs
│   │   └── ratings/               # Customer ratings
│   └── lib/
│       ├── auth/                  # JWT helpers
│       └── db/                    # MongoDB connection & Mongoose models
├── components/                    # Reusable UI modals & theme provider
└── scripts/                       # Database seed & utility scripts
```

---

## Setup & Installation Instructions

1. **Clone the repository**
   ```bash
   git clone https://github.com/Pranjalso/The-Dining-Co..git
   cd The-Dining-Co.
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory:
   ```env
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   JWT_REFRESH_SECRET=your_jwt_refresh_secret
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Testing, Debugging & Known Limitations

### Testing & Verification
- Verified TypeScript types (`npx tsc --noEmit`) and production build (`npm run build`) with 0 errors.
- Tested end-to-end customer ordering flow (Menu → Cart → Checkout → Payment → Order Confirmation) and admin order status updates.
- Validated that `cancelled` orders are excluded from `/api/orders/[slug]/stats` revenue calculations.

### Known Limitations
- **Static UPI / Table QR**: Direct browser `upi://pay` intents for certain BharatQR-only merchant VPAs (`mab.*@axisbank`) are restricted by NPCI without a signed Payment Gateway (e.g., Razorpay/Cashfree). In those cases, customers scan the physical table QR and confirm the order.
- **Polling vs WebSockets**: Order updates use 3-second SWR polling rather than WebSockets for serverless compatibility on Vercel.

---

## AI Development Experience (Code0 VS Code Extension)
During development, **Code0** ([VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0)) was used as an AI coding assistant inside VS Code across key engineering tasks:

1. **Multi-Tenant API & Schema Understanding**:
   - *How Code0 helped*: Assisted in tracing how `cafeSlug` isolates data across `cafes`, `menuitems`, `orders`, and `admins` collections.
   - *Independent verification*: Verified Mongoose indexes and API route filters (`/api/menu/[slug]`, `/api/orders/[slug]`) to ensure zero cross-cafe data leakage.
   - *Outcome*: Safely onboarded multiple cafes without affecting existing live cafe data.

2. **Checkout & Payment Flow Refactoring**:
   - *How Code0 helped*: Helped simplify `app/[menupages]/menu/checkout/payment/page.tsx` and `order-confirmation/page.tsx` into a minimal mobile-first UI with `Pay Online` and `Cash at Counter` options.
   - *Independent verification*: Tested the complete checkout-to-confirmation flow in a mobile viewport and verified order creation in MongoDB.
   - *Outcome*: Reduced UI clutter and improved mobile usability.

3. **Theme Consistency & UI Debugging**:
   - *How Code0 helped*: Identified why the primary button in `components/ItemCustomizationModal.tsx` was invisible in the `light-green-creme` theme and suggested using the theme-aware `menu-primary-btn` class.
   - *Independent verification*: Tested the modal across all three themes (`warm-beige`, `red-black`, `light-green-creme`).
   - *Outcome*: Consistent button visibility and contrast across all themes.

4. **Admin Navigation & Notification Performance**:
   - *How Code0 helped*: Suggested enabling Next.js `<Link prefetch={true}>` in `app/[menupages]/admin/layout.tsx` and tuning SWR `refreshInterval` to `3000ms` with `revalidateOnFocus`.
   - *Independent verification*: Verified faster route transitions and timely sidebar badge updates for incoming orders.
   - *Outcome*: Snappier admin portal navigation and more reliable order alerts.
