<?php
/**
 * KidCurator AI — Parent Authentication Endpoint
 * POST ./api/auth.php
 * Actions: register | login | logout
 */

declare(strict_types=1);
require_once __DIR__ . '/common.php';

kc_start_session();
$pdo = kc_db();
if (!$pdo) {
    kc_respond(['ok' => false, 'error' => 'Database is not configured yet. Create config.php on Hostinger.'], 503);
}

$input = kc_json_input();
$action = $input['action'] ?? '';

if ($action === 'logout') {
    $_SESSION = [];
    session_destroy();
    kc_respond(['ok' => true]);
}

if ($action === 'register') {
    $email = trim(mb_strtolower((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');
    $displayName = trim((string)($input['displayName'] ?? 'Parent'));
    $childName = trim((string)($input['childName'] ?? 'Maya'));
    $childAge = max(2, min(10, (int)($input['childAge'] ?? 4)));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        kc_respond(['ok' => false, 'error' => 'Please enter a valid email address.'], 422);
    }
    if (strlen($password) < 8) {
        kc_respond(['ok' => false, 'error' => 'Password must be at least 8 characters.'], 422);
    }

    $exists = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $exists->execute([':email' => $email]);
    if ($exists->fetch()) {
        kc_respond(['ok' => false, 'error' => 'An account with this email already exists. Try signing in.'], 409);
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare(
        'INSERT INTO users (email, password_hash, display_name) VALUES (:email, :hash, :name)'
    );
    $stmt->execute([
        ':email' => $email,
        ':hash'  => $hash,
        ':name'  => $displayName ?: 'Parent',
    ]);
    $userId = (int)$pdo->lastInsertId();

    $childStmt = $pdo->prepare(
        'INSERT INTO child_profiles (user_id, nickname, age_years) VALUES (:uid, :nick, :age)'
    );
    $childStmt->execute([
        ':uid'  => $userId,
        ':nick' => $childName ?: 'Maya',
        ':age'  => $childAge,
    ]);

    session_regenerate_id(true);
    $_SESSION['kc_user_id'] = $userId;

    kc_respond([
        'ok'   => true,
        'user' => [
            'id'          => $userId,
            'email'       => $email,
            'displayName' => $displayName ?: 'Parent',
            'planTier'    => 'free',
        ],
    ], 201);
}

if ($action === 'login') {
    $email = trim(mb_strtolower((string)($input['email'] ?? '')));
    $password = (string)($input['password'] ?? '');

    $stmt = $pdo->prepare('SELECT id, email, password_hash, display_name, plan_tier FROM users WHERE email = :email LIMIT 1');
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        kc_respond(['ok' => false, 'error' => 'Invalid email or password.'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['kc_user_id'] = (int)$user['id'];

    kc_respond([
        'ok'   => true,
        'user' => [
            'id'          => (int)$user['id'],
            'email'       => $user['email'],
            'displayName' => $user['display_name'],
            'planTier'    => $user['plan_tier'],
        ],
    ]);
}

kc_respond(['ok' => false, 'error' => 'Unsupported auth action.'], 400);
