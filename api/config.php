<?php
// Отображение ошибок (на хостинге выключить display_errors)
ini_set('display_errors', 0);
ini_set('display_startup_errors', 0);
error_reporting(E_ALL);

define('DB_PREFIX', 'leasing_');

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigin = '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin) {
    $originHost = parse_url($origin, PHP_URL_HOST);
    // Разрешаем same-origin и локальную разработку
    $localHosts = ['localhost', '127.0.0.1'];
    if ($originHost && ($originHost === $host || in_array($originHost, $localHosts, true))) {
        $allowedOrigin = $origin;
    }
}
if ($allowedOrigin) {
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

session_start();

// Настройки подключения к базе данных.
// Локально: localhost, leasing_db, root, пустой пароль.
// На хостинге укажите данные из панели хостинга (хост, имя базы, логин, пароль, порт).
$dbHost = 'localhost';
$dbName = 'leasing_db';
$dbUser = 'root';
$dbPass = '';
$dbPort = 3306;

try {
    $pdo = new PDO("mysql:host=$dbHost;port=$dbPort;dbname=$dbName;charset=utf8mb4", $dbUser, $dbPass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch(PDOException $e) {
    @file_put_contents(__DIR__ . '/db_error.log', date('Y-m-d H:i:s') . ' ' . $e->getMessage() . PHP_EOL, FILE_APPEND);
    http_response_code(500);
    echo json_encode(['error' => 'Ошибка подключения к базе данных']);
    exit;
}

function isLoggedIn() {
    return isset($_SESSION['user_id']);
}
function isAdmin() {
    return isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'admin';
}
function jsonResponse($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}
function requireAuth() {
    if (!isLoggedIn()) jsonResponse(['error' => 'Unauthorized'], 401);
}
function requireAdmin() {
    if (!isAdmin()) jsonResponse(['error' => 'Forbidden'], 403);
}
function table($name) {
    return DB_PREFIX . $name;
}
function write_log($message) {
    $logFile = __DIR__ . '/debug.log';
    $line = '[' . date('Y-m-d H:i:s') . '] ' . $message . PHP_EOL;
    @file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX);
}
if (getenv('APP_DEBUG') === '1') {
    write_log($_SERVER['REQUEST_METHOD'] . ' ' . ($_SERVER['REQUEST_URI'] ?? ''));
}

function ensurePaymentSchedule($pdo, $orderId) {
    $stmt = $pdo->prepare("SELECT * FROM " . table('orders') . " WHERE id = ?");
    $stmt->execute([$orderId]);
    $order = $stmt->fetch();
    if (!$order || $order['status'] !== 'active') {
        return;
    }
    if (empty($order['start_date'])) {
        $order['start_date'] = date('Y-m-d');
        $upd = $pdo->prepare("UPDATE " . table('orders') . " SET start_date = ? WHERE id = ?");
        $upd->execute([$order['start_date'], $orderId]);
    }

    $term = max(1, (int)$order['lease_term']);
    $monthly = round((float)$order['monthly_payment'], 2);
    $total = round((float)$order['total_amount'], 2);
    $startDate = new DateTime($order['start_date']);

    $stmt = $pdo->prepare("SELECT COUNT(*) FROM " . table('payment_schedules') . " WHERE order_id = ?");
    $stmt->execute([$orderId]);
    $existing = (int)$stmt->fetchColumn();

    if ($existing === 0) {
        $paidLeft = round((float)$order['paid_amount'], 2);
        $insert = $pdo->prepare("INSERT INTO " . table('payment_schedules') . " (order_id, period_no, due_date, amount, status, paid_at) VALUES (?, ?, ?, ?, ?, ?)");
        for ($i = 1; $i <= $term; $i++) {
            $amount = ($i === $term) ? round($total - $monthly * ($term - 1), 2) : $monthly;
            if ($amount <= 0) { $amount = $monthly; }
            $due = clone $startDate;
            $due->modify('+' . ($i - 1) . ' months');
            if ($paidLeft >= $amount - 0.001) {
                $paidLeft = round($paidLeft - $amount, 2);
                $insert->execute([$orderId, $i, $due->format('Y-m-d'), $amount, 'paid', date('Y-m-d H:i:s')]);
            } else {
                $insert->execute([$orderId, $i, $due->format('Y-m-d'), $amount, 'planned', null]);
            }
        }
        return;
    }

    if ($existing < $term) {
        $insert = $pdo->prepare("INSERT INTO " . table('payment_schedules') . " (order_id, period_no, due_date, amount, status) VALUES (?, ?, ?, ?, 'planned')");
        for ($i = $existing + 1; $i <= $term; $i++) {
            $amount = ($i === $term) ? round($total - $monthly * ($term - 1), 2) : $monthly;
            if ($amount <= 0) { $amount = $monthly; }
            $due = clone $startDate;
            $due->modify('+' . ($i - 1) . ' months');
            $insert->execute([$orderId, $i, $due->format('Y-m-d'), $amount]);
        }
    }
}
