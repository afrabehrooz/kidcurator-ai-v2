<?php
/**
 * KidCurator AI — App Bootstrap Endpoint
 * GET ./api/bootstrap.php
 * Returns system health, logged-in parent/child profile, user plans, check-ins, and Field Notes.
 */

declare(strict_types=1);
require_once __DIR__ . '/common.php';

$cfg = kc_config();
$pdo = kc_db();
$userId = kc_current_user_id();

$systemStatus = [
    'dbConnected'       => $pdo !== null,
    'geminiConfigured'  => !empty($cfg['GEMINI_API_KEY']),
    'youtubeConfigured' => !empty($cfg['YOUTUBE_API_KEY']),
];

if (!$pdo) {
    kc_respond([
        'ok'           => true,
        'mode'         => 'local_fallback',
        'systemStatus' => $systemStatus,
        'user'         => null,
    ]);
}

$user = null;
$child = null;
$userPlans = [];
$checkins = [];

if ($userId) {
    $uStmt = $pdo->prepare('SELECT id, email, display_name, plan_tier, ad_buffer_enabled, curtain_guard_enabled FROM users WHERE id = :id LIMIT 1');
    $uStmt->execute([':id' => $userId]);
    if ($row = $uStmt->fetch()) {
        $user = [
            'id'                  => (int)$row['id'],
            'email'               => $row['email'],
            'displayName'         => $row['display_name'],
            'planTier'            => $row['plan_tier'],
            'adBufferEnabled'     => (bool)$row['ad_buffer_enabled'],
            'curtainGuardEnabled' => (bool)$row['curtain_guard_enabled'],
        ];
    }

    $cStmt = $pdo->prepare('SELECT id, nickname, age_years FROM child_profiles WHERE user_id = :uid ORDER BY id ASC LIMIT 1');
    $cStmt->execute([':uid' => $userId]);
    if ($cRow = $cStmt->fetch()) {
        $child = [
            'id'   => (int)$cRow['id'],
            'name' => $cRow['nickname'],
            'age'  => (int)$cRow['age_years'],
        ];
    }

    $pStmt = $pdo->prepare('SELECT id, skill_slug, concern_prompt, title, age_years, plan_payload_json, approved_for_kids_home FROM skill_plans WHERE user_id = :uid AND status = "active" ORDER BY created_at DESC LIMIT 20');
    $pStmt->execute([':uid' => $userId]);
    foreach ($pStmt->fetchAll() as $p) {
        $payload = json_decode($p['plan_payload_json'], true);
        if (is_array($payload)) {
            $payload['dbId'] = (int)$p['id'];
            $payload['approvedForKidsHome'] = (bool)$p['approved_for_kids_home'];
            $userPlans[] = $payload;
        }
    }

    $logStmt = $pdo->prepare(
        'SELECT m.outcome, m.parent_note, m.created_at, sp.title AS skill_title
         FROM moment_checkins m
         LEFT JOIN skill_plans sp ON sp.id = m.plan_id
         WHERE m.user_id = :uid
         ORDER BY m.created_at DESC LIMIT 15'
    );
    $logStmt->execute([':uid' => $userId]);
    foreach ($logStmt->fetchAll() as $l) {
        $checkins[] = [
            'date'       => date('M j', strtotime($l['created_at'])),
            'skillTitle' => $l['skill_title'] ?: 'Practice Moment',
            'outcome'    => $l['outcome'] ?: 'clicked',
            'note'       => $l['parent_note'] ?: '',
        ];
    }
}

// Fetch approved community Field Notes
$notesStmt = $pdo->query(
    'SELECT n.id, n.skill_slug, n.skill_label, n.child_age, n.situation_summary, n.tweak_that_worked, n.outcome_tag, n.helpful_count,
            COALESCE(u.display_name, n.author_alias, "Parent") AS parent_name
     FROM community_field_notes n
     LEFT JOIN users u ON u.id = n.user_id
     WHERE n.moderation_status = "approved"
     ORDER BY n.helpful_count DESC, n.created_at DESC
     LIMIT 30'
);

$fieldNotes = [];
foreach ($notesStmt->fetchAll() as $n) {
    $fieldNotes[] = [
        'id'             => 'db-' . $n['id'],
        'dbId'           => (int)$n['id'],
        'skillSlug'      => $n['skill_slug'],
        'skillLabel'     => $n['skill_label'],
        'parentName'     => $n['parent_name'],
        'childAge'       => (int)$n['child_age'],
        'outcomeTag'     => $n['outcome_tag'],
        'situation'      => $n['situation_summary'],
        'tweak'          => $n['tweak_that_worked'],
        'helpful'        => (int)$n['helpful_count'],
        'helpfulClicked' => false,
    ];
}

// Also fetch curated scene overrides (so admin can add YouTube IDs in phpMyAdmin without editing JS!)
$scenesStmt = $pdo->query('SELECT skill_slug, youtube_video_id, channel_name, title, start_sec, end_sec FROM curated_scenes WHERE is_active = 1');
$curatedScenes = [];
foreach ($scenesStmt->fetchAll() as $s) {
    $curatedScenes[$s['skill_slug']] = [
        'youtubeId'   => $s['youtube_video_id'],
        'channel'     => $s['channel_name'],
        'title'       => $s['title'],
        'startSec'    => (int)$s['start_sec'],
        'endSec'      => (int)$s['end_sec'],
    ];
}

kc_respond([
    'ok'            => true,
    'mode'          => 'live',
    'systemStatus'  => $systemStatus,
    'user'          => $user,
    'child'         => $child,
    'userPlans'     => $userPlans,
    'checkins'      => $checkins,
    'fieldNotes'    => $fieldNotes,
    'curatedScenes' => $curatedScenes,
]);
