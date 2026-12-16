<?php
// Configuration Example for Namecheap cPanel deployment
session_start();

define('DB_HOST', 'localhost');
define('DB_NAME', 'cpaneluser_marys_sendoff');
define('DB_USER', 'cpaneluser_dbuser');
define('DB_PASS', 'YourSecurePasswordHere123!');
define('APP_URL', 'https://yourdomain.com');

function get_db_connection() {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}
