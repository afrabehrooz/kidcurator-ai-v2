-- KidCurator AI — Production Hostinger MySQL 8+ Schema (Idempotent + Seeded)
-- Safe to import in Hostinger hPanel -> phpMyAdmin.

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL DEFAULT 'Parent',
  plan_tier ENUM('free', 'plus') NOT NULL DEFAULT 'free',
  ad_buffer_enabled TINYINT(1) NOT NULL DEFAULT 1,
  curtain_guard_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS child_profiles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  nickname VARCHAR(60) NOT NULL DEFAULT 'Maya',
  age_years TINYINT UNSIGNED NOT NULL DEFAULT 4,
  interests_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Curated, pre-vetted YouTube scenes (0 YouTube API quota units per parent request!)
-- Tip: Add verified 11-char youtube_video_id values here anytime in phpMyAdmin.
CREATE TABLE IF NOT EXISTS curated_scenes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  youtube_video_id VARCHAR(20) NOT NULL,
  channel_name VARCHAR(120) NOT NULL,
  title VARCHAR(200) NOT NULL,
  skill_slug VARCHAR(80) NOT NULL,
  min_age TINYINT UNSIGNED NOT NULL DEFAULT 2,
  max_age TINYINT UNSIGNED NOT NULL DEFAULT 8,
  start_sec INT UNSIGNED NOT NULL DEFAULT 0,
  end_sec INT UNSIGNED NOT NULL DEFAULT 150,
  why_it_works TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  embeddable_verified_at TIMESTAMP NULL,
  INDEX idx_skill_age (skill_slug, min_age, max_age),
  UNIQUE KEY uniq_video_slice (youtube_video_id, start_sec, end_sec)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS skill_plans (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  child_id BIGINT UNSIGNED NULL,
  source_type ENUM('pack', 'ai_custom') NOT NULL DEFAULT 'ai_custom',
  skill_slug VARCHAR(80) NOT NULL,
  concern_prompt VARCHAR(300) NOT NULL,
  title VARCHAR(160) NOT NULL,
  age_years TINYINT UNSIGNED NOT NULL DEFAULT 4,
  plan_payload_json JSON NOT NULL,
  status ENUM('active', 'completed', 'archived') NOT NULL DEFAULT 'active',
  approved_for_kids_home TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_status (user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS moment_checkins (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  plan_id BIGINT UNSIGNED NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  beat_watched_at TIMESTAMP NULL,
  beat_practiced_at TIMESTAMP NULL,
  outcome ENUM('clicked', 'needs_retry', 'adapted') NOT NULL DEFAULT 'clicked',
  parent_note TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES skill_plans(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS community_field_notes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  author_alias VARCHAR(80) NULL,
  skill_slug VARCHAR(80) NOT NULL,
  skill_label VARCHAR(80) NOT NULL,
  child_age TINYINT UNSIGNED NOT NULL DEFAULT 4,
  situation_summary VARCHAR(200) NOT NULL,
  tweak_that_worked TEXT NOT NULL,
  outcome_tag VARCHAR(40) NOT NULL DEFAULT 'Great Tweak',
  helpful_count INT UNSIGNED NOT NULL DEFAULT 1,
  moderation_status ENUM('pending', 'approved', 'hidden') NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_skill_mod (skill_slug, moderation_status, helpful_count)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS youtube_query_cache (
  query_hash CHAR(64) PRIMARY KEY,
  query_text VARCHAR(255) NOT NULL,
  results_json JSON NOT NULL,
  expires_at TIMESTAMP NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial helpful Community Field Notes (only if table is empty)
INSERT INTO community_field_notes (author_alias, skill_slug, skill_label, child_age, situation_summary, tweak_that_worked, outcome_tag, helpful_count)
SELECT * FROM (
  SELECT 'Elena M.' AS author_alias, 'taking-turns' AS skill_slug, 'Taking Turns' AS skill_label, 4 AS child_age,
         'My 4yo grabbed every Magnatile whenever her cousin came over.' AS situation_summary,
         'We let my daughter be the "Timer Keeper" during her cousin''s turn—holding the visual sun timer made waiting feel like an important job.' AS tweak_that_worked,
         'Worked by Day 2' AS outcome_tag, 34 AS helpful_count
  UNION ALL
  SELECT 'Marcus T.', 'taking-turns', 'Taking Turns', 4,
         '20 seconds felt too long on our very first try of Block Swap.',
         'We started with silly 5-second speed turns ("Zoom! Your turn! Zoom! My turn!") to get giggles first, then stretched to 20 seconds the next evening.',
         'Great Tweak', 27
  UNION ALL
  SELECT 'Priya K.', 'waiting-calmly', 'Waiting Calmly', 3,
         '5:30 PM dinner prep always ended in leg-clinging tears.',
         'We taped the 3 Waiting Jobs printable to the bottom of the fridge at eye level. Letting him point to "Color Spy" stopped the whining before it started.',
         'Worked Day 1', 41
  UNION ALL
  SELECT 'Devon R.', 'big-feelings', 'Big Feelings', 5,
         'He ignored "take a deep breath" whenever he was actually angry.',
         'Playing Crash & Cocoa Breath when he was happy was the unlock. When I knocked over MY pillow tower and acted grumpy, he loved coaching me through a cocoa breath.',
         'Took a Few Tries', 19
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM community_field_notes LIMIT 1);
