<?php
/**
 * KidCurator AI — Shared PHP 8 Utilities (DB, Sessions, JSON, HTTP)
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function kc_start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);

    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 14, // 14 days
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function kc_config(): array {
    static $cfg = null;
    if ($cfg !== null) {
        return $cfg;
    }
    $path = dirname(__DIR__) . '/config.php';
    if (is_file($path)) {
        $loaded = require $path;
        if (is_array($loaded)) {
            $cfg = $loaded;
            return $cfg;
        }
    }
    $cfg = [
        'DB_HOST'         => getenv('DB_HOST') ?: '',
        'DB_NAME'         => getenv('DB_NAME') ?: '',
        'DB_USER'         => getenv('DB_USER') ?: '',
        'DB_PASS'         => getenv('DB_PASS') ?: '',
        'GEMINI_API_KEY'  => getenv('GEMINI_API_KEY') ?: '',
        'GEMINI_MODEL'    => getenv('GEMINI_MODEL') ?: 'gemini-2.5-flash',
        'YOUTUBE_API_KEY' => getenv('YOUTUBE_API_KEY') ?: '',
        'APP_DEBUG'       => false,
    ];
    return $cfg;
}

function kc_db(): ?PDO {
    static $pdo = false;
    if ($pdo !== false) {
        return $pdo;
    }
    $cfg = kc_config();
    if (empty($cfg['DB_NAME']) || empty($cfg['DB_USER'])) {
        $pdo = null;
        return null;
    }
    try {
        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;charset=utf8mb4',
            $cfg['DB_HOST'] ?: 'localhost',
            $cfg['DB_NAME']
        );
        $pdo = new PDO($dsn, $cfg['DB_USER'], $cfg['DB_PASS'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        return $pdo;
    } catch (Throwable $e) {
        $pdo = null;
        return null;
    }
}

function kc_json_input(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function kc_respond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function kc_current_user_id(): ?int {
    kc_start_session();
    return isset($_SESSION['kc_user_id']) ? (int)$_SESSION['kc_user_id'] : null;
}

function kc_http_json(string $url, ?array $postBody = null, array $headers = [], int $timeout = 18): array {
    if (!function_exists('curl_init')) {
        return ['ok' => false, 'status' => 0, 'error' => 'cURL extension unavailable'];
    }
    $ch = curl_init($url);
    $reqHeaders = array_merge(['Accept: application/json'], $headers);
    if ($postBody !== null) {
        $reqHeaders[] = 'Content-Type: application/json';
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($postBody));
    }
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $reqHeaders,
        CURLOPT_TIMEOUT        => $timeout,
        CURLOPT_SSL_VERIFYPEER => true,
    ]);
    $body = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($body === false) {
        return ['ok' => false, 'status' => $status, 'error' => $err ?: 'HTTP request failed'];
    }
    $json = json_decode($body, true);
    return [
        'ok'     => $status >= 200 && $status < 300,
        'status' => $status,
        'data'   => is_array($json) ? $json : null,
        'raw'    => $body,
    ];
}
