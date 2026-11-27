<?php
/**
 * KidCurator AI — Family Profile & Guardrail Settings Endpoint
 * POST ./api/profile.php
 */

declare(strict_types=1);
require_once __DIR__ . '/common.php';

$pdo = kc_db();
$userId = kc_current_user_id();
if (!$pdo || !$userId) {
    kc_respond(['ok' => true, 'persisted' => false]);
}

$input = kc_json_input();
$childName = trim((string)($input['childName'] ?? 'Maya')) ?: 'Maya';
$childAge = max(2, min(10, (int)($input['childAge'] ?? 4)));
$adBuffer = !empty($input['adBufferEnabled']) ? 1 : 0;
$curtainGuard = !empty($input['curtainGuardEnabled']) ? 1 : 0;

$uStmt = $pdo->prepare('UPDATE users SET ad_buffer_enabled = :ad, curtain_guard_enabled = :curtain WHERE id = :uid');
$uStmt->execute([':ad' => $adBuffer, ':curtain' => $curtainGuard, ':uid' => $userId]);

$cCheck = $pdo->prepare('SELECT id FROM child_profiles WHERE user_id = :uid ORDER BY id ASC LIMIT 1');
$cCheck->execute([':uid' => $userId]);
if ($row = $cCheck->fetch()) {
    $cUpd = $pdo->prepare('UPDATE child_profiles SET nickname = :nick, age_years = :age WHERE id = :id');
    $cUpd->execute([':nick' => mb_substr($childName, 0, 60), ':age' => $childAge, ':id' => $row['id']]);
} else {
    $cIns = $pdo->prepare('INSERT INTO child_profiles (user_id, nickname, age_years) VALUES (:uid, :nick, :age)');
    $cIns->execute([':uid' => $userId, ':nick' => mb_substr($childName, 0, 60), ':age' => $childAge]);
}

kc_respond(['ok' => true, 'persisted' => true]);
