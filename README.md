# KidCurator AI — Watch Together, Practice Offline

A calm, mobile-first PWA built for **Hostinger shared hosting** (vanilla HTML, CSS, ES6 JavaScript, PHP 8, and MySQL 8) with **Gemini 2.5 Flash** for 3-beat + 7-step plan generation and the **YouTube IFrame Player + Data API v3** for quota-safe curated scenes.

## Core Experience
- **Tonight's 10-Minute Moment (3 Guided Beats):**
  1. **Watch Together (2–3 min):** Pre-vetted scene slice + pre-watch curiosity line + 1 mid-scene Pause & Wonder prompt.
  2. **Play Offline (5 min):** Illustrated mini-activity + interactive visual Turn Timer + `@media print` Printable Worksheet.
  3. **Spot Tomorrow (1 min):** 1 reusable magic phrase, 2 concrete cues to notice tomorrow, and a 5-second Check-In.
- **Expandable 7-Step Plan Drawer:** Keeps the full 7-step pedagogical arc accessible without overwhelming busy parents up front.
- **Kids Home + Theater Curtain Guard:** Parent-approved shelf (no search bar, Hold-to-Exit parent gate) and a Scene-End Curtain that drops 1.5s before `endSec` to cover YouTube related-video tiles and bridge straight into offline play.
- **Parent Field Notes:** Skill-tagged 2-sentence tweaks from other parents that can be saved straight into Beat 2 of your active plan.

## 3-Minute Hostinger Deployment
1. **GitHub → Hostinger Git:** Connect this repo to Hostinger hPanel → **Advanced → Git** (into a subfolder like `public_html/kidcurator-v2` or root `public_html`).
2. **Import MySQL Schema:** Open Hostinger **phpMyAdmin**, select your database, and import `backend/schema.sql`.
3. **Create `config.php` on Hostinger:** Copy `config.example.php` to `config.php` via Hostinger File Manager (never commit `config.php` to GitHub) and paste your MySQL credentials, `GEMINI_API_KEY`, and `YOUTUBE_API_KEY`.
4. **Verify Setup:** Open the deployed URL → tap the **Family** tab to see live green status badges for MySQL, Gemini, and YouTube.
