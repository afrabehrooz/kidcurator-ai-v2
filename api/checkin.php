<?php
/**
 * KidCurator AI — Moment Check-In & Kids Home Approval Endpoint
 * POST ./api/checkin.php
 */

declare(strict_types=1);
require_once __DIR__ . '/common.php';

$pdo = kc_db();
$userId = kc_current_user_id();
if (!$pdo || !$userId) {
    kc_respond(['ok' => true, 'persisted' => false]);
}

$input = kc_json_input();
$action = $input['action'] ?? 'checkin';

if ($action === 'toggle_approve') {
    $planDbId = (int)($input['planDbId'] ?? 0);
    $approved = !empty($input['approved']) ? 1 : 0;
    if ($planDbId > 0) {
        $stmt = $pdo->prepare('UPDATE skill_plans SET approved_for_kids_home = :app WHERE id = :id AND user_id = :uid');
        $stmt->execute([':app' => $approved, ':id' => $planDbId, ':uid' => $userId]);
    }
    kc_respond(['ok' => true, 'persisted' => true]);
}

$planDbId = !empty($input['planDbId']) ? (int)$input['planDbId'] : null;
$outcome = in_array($input['outcome'] ?? '', ['clicked', 'needs_retry', 'adapted'], true)
    ? $input['outcome']
    : 'clicked';
$note = trim((string)($input['note'] ?? ''));

$stmt = $pdo->prepare(
    'INSERT INTO moment_checkins (plan_id, user_id, beat_watched_at, beat_practiced_at, outcome, parent_note)
     VALUES (:pid, :uid, NOW(), NOW(), :outcome, :note)'
);
$stmt->execute([
    ':pid'     => $planDbId,
    ':uid'     => $userId,
    ':outcome' => $outcome,
    ':note'    => mb_substr($note, 0, 500),
]);

kc_respond(['ok' => true, 'persisted' => true, 'id' => (int)$pdo->lastInsertId()]);
