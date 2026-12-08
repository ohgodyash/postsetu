# PRODUCT.md — PostSetu

## 1. Vision
**PostSetu** ("Setu" = bridge) is an original, India-first social media publishing and scheduling web application. It helps Indian creators, small businesses, and solo founders publish and schedule posts to their **Instagram Professional accounts** and **Facebook Pages** from one calm, fast, and reliable workspace.

## 2. Target User
- Indian solo founders, local businesses, D2C brands, and creators.
- Often working from a laptop or mobile phone.
- Needs a clutter-free interface in **Indian Standard Time (IST, UTC+05:30)** without bloated enterprise tools.

## 3. Core Features (Exactly Three)
### Feature 1: Connect Accounts
- Users sign in to PostSetu with Supabase Auth.
- Users connect their **Facebook Pages** and linked **Instagram Professional (Business or Creator) accounts** using official Meta OAuth.
- Users can view connected accounts (name, platform badge, connection status) and disconnect an account at any time.

### Feature 2: Create Once, Publish Across Accounts
- Users write a caption and optionally attach media (images, stored in Supabase Storage).
- Users select one or more connected accounts (Instagram and/or Facebook Page).
- Users can preview how the post looks and click **Publish Now** to publish immediately via the official Meta Graph API / Instagram Graph API.
- Clear per-account status is shown (Published / Failed with a plain-English error reason).

### Feature 3: Schedule for Future Publishing
- Instead of publishing immediately, users pick a future date and time in **IST (Asia/Kolkata)** by default.
- Scheduled posts are saved in Supabase PostgreSQL with status `scheduled`.
- **Supabase Cron** automatically triggers publishing when the scheduled time arrives, updating each target's status (`published` or `failed`).
- Users can view upcoming scheduled posts, edit or cancel/delete them before they run, and see past published/failed history.

## 4. Explicit Product Restrictions (Non-Goals)
To keep PostSetu focused, fast, and free-tier friendly, we will **not** build:
- AI content generation
- Analytics or engagement metrics
- Team management / multi-user workspaces
- Campaign management
- WhatsApp integration
- Subscription payments / billing
- Festival calendars
- Other social platforms (LinkedIn, X, YouTube, etc.)

## 5. Design & UX Principles
- **Original & Minimal**: Clean, spacious, high-contrast UI built with Tailwind CSS and shadcn/ui. No copied templates or third-party branding.
- **India-First Defaults**:
  - All dates and times default to **IST (`Asia/Kolkata`, UTC+05:30)** with clear `IST` labels (e.g., `15 Dec 2026, 6:30 PM IST`).
  - Friendly, plain-English helper text (especially for Meta account requirements, such as needing an Instagram Professional account linked to a Facebook Page).
- **Responsive**: Works smoothly on both desktop browsers and mobile screens.
