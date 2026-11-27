<?php
/**
 * KidCurator AI — Hostinger Server Configuration Template
 *
 * INSTRUCTIONS ON HOSTINGER:
 * 1. Duplicate this file on Hostinger as `config.php` (never commit `config.php` to GitHub).
 * 2. Fill in your Hostinger MySQL credentials from hPanel -> Databases.
 * 3. Paste your Gemini API key and YouTube Data API v3 key.
 */

return [
    'DB_HOST'         => 'localhost',
    'DB_NAME'         => 'u123456789_kidcurator',
    'DB_USER'         => 'u123456789_kiduser',
    'DB_PASS'         => 'CHANGE_ME_STRONG_DB_PASSWORD',

    'GEMINI_API_KEY'  => '', // From Google AI Studio (Gemini 2.5 Flash)
    'GEMINI_MODEL'    => 'gemini-2.5-flash',
    'YOUTUBE_API_KEY' => '', // From Google Cloud Console (YouTube Data API v3)

    'APP_DEBUG'       => false,
];
