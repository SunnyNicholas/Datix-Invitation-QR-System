<?php
// Sample Send-Off Configuration File
// Deployable on Namecheap Stellar Shared Hosting

session_start();

define('DB_HOST', process_env('DB_HOST', 'localhost'));
define('DB_NAME', process_env('DB_NAME', 'marys_sendoff_db'));
define('DB_USER', process_env('DB_USER', 'root'));
define('DB_PASS', process_env('DB_PASS', ''));
define('APP_URL', process_env('APP_URL', 'https://yourdomain.com'));

function get_db_connection() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            die("Database Connection Error: " . $e->getMessage());
        }
    }
    return $pdo;
}

function process_env($key, $default = '') {
    return getenv($key) ?: $default;
}

function generate_csrf_token() {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf_token($token) {
    return isset($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
}

function require_auth($role = null) {
    if (empty($_SESSION['user_id'])) {
        header("Location: /login.php");
        exit;
    }
    if ($role && $_SESSION['user_role'] !== $role && $_SESSION['user_role'] !== 'ADMIN') {
        die("Unauthorized Access");
    }
}
