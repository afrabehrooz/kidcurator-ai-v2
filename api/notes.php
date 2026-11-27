<?php
/**
 * KidCurator AI — Community Parent Field Notes Endpoint
 * POST ./api/notes.php
 * Actions: create | helpful
 */

declare(strict_types=1);
require_once __DIR__ . '/common.php';

$pdo = kc_db();
if (!$pdo) {
    kc_respond(['ok' => true, 'persisted' => false]);
}

$userId = kc_current_user_id();
$input = kc_json_input();
$action = $input['action'] ?? 'create';

if ($action === 'helpful') {
    $noteId = (int)($input['noteId'] ?? 0);
    if ($noteId > 0) {
        $stmt = $pdo->prepare('UPDATE community_field_notes SET helpful_count = helpful_count + 1 WHERE id = :id');
        $stmt->execute([':id' => $noteId]);
    }
    kc_respond(['ok' => true, 'persisted' => true]);
}

if ($action === 'create') {
    $skillSlug = preg_replace('/[^a-z0-9\-]/', '', (string)($input['skillSlug'] ?? 'taking-turns')) ?: 'taking-turns';
    $skillLabel = trim((string)($input['skillLabel'] ?? 'Taking Turns'));
    $childAge = max(2, min(10, (int)($input['childAge'] ?? 4)));
    $outcomeTag = trim((string)($input['outcomeTag'] ?? 'Great Tweak'));
    $situation = trim((string)($input['situation'] ?? ''));
    $tweak = trim((string)($input['tweak'] ?? ''));
    $alias = trim((string)($input['parentName'] ?? 'Parent'));

    if ($situation === '' || $tweak === '') {
        kc_respond(['ok' => false, 'error' => 'Please fill in both the situation and what worked.'], 422);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO community_field_notes
            (user_id, author_alias, skill_slug, skill_label, child_age, situation_summary, tweak_that_worked, outcome_tag, helpful_count, moderation_status)
         VALUES (:uid, :alias, :slug, :label, :age, :sit, :tweak, :tag, 1, "approved")'
    );
    $stmt->execute([
        ':uid'   => $userId,
        ':alias' => mb_substr($alias, 0, 80),
        ':slug'  => $skillSlug,
        ':label' => mb_substr($skillLabel, 0, 80),
        ':age'   => $childAge,
        ':sit'   => mb_substr($situation, 0, 200),
        ':tweak' => mb_substr($tweak, 0, 600),
        ':tag'   => mb_substr($outcomeTag, 0, 40),
    ]);

    kc_respond(['ok' => true, 'persisted' => true, 'dbId' => (int)$pdo->lastInsertId()], 201);
}

kc_respond(['ok' => false, 'error' => 'Invalid notes action.'], 400);
