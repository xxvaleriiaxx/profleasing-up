<?php
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Метод не поддерживается'], JSON_UNESCAPED_UNICODE);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) {
    $data = $_POST;
}

$name = trim((string)($data['name'] ?? ''));
$email = mb_strtolower(trim((string)($data['email'] ?? '')));
$consent = !empty($data['consent']) && $data['consent'] !== 'false';

if ($name === '' || mb_strlen($name) > 60) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Укажите имя (до 60 символов).'], JSON_UNESCAPED_UNICODE);
    exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Проверьте правильность e-mail.'], JSON_UNESCAPED_UNICODE);
    exit;
}
if (!$consent) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'Нужно согласие на обработку персональных данных.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$dir = __DIR__ . '/../storage';
if (!is_dir($dir)) {
    @mkdir($dir, 0755, true);
}
$file = $dir . '/subscribers.json';
$list = [];
if (is_file($file)) {
    $decoded = json_decode((string)file_get_contents($file), true);
    if (is_array($decoded)) {
        $list = $decoded;
    }
}

foreach ($list as $item) {
    if (($item['email'] ?? '') === $email && ($item['status'] ?? '') === 'confirmed') {
        echo json_encode(['success' => true, 'message' => 'Этот e-mail уже подтверждён и подписан на новости.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

$token = bin2hex(random_bytes(16));
$list[] = [
    'name' => $name,
    'email' => $email,
    'consent' => true,
    'status' => 'pending',
    'token' => $token,
    'created_at' => date('c'),
    'ip' => $_SERVER['REMOTE_ADDR'] ?? ''
];
file_put_contents($file, json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), LOCK_EX);

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$base = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/'))), '/');
$confirmUrl = $scheme . $host . $base . '/confirm.php?token=' . urlencode($token) . '&email=' . urlencode($email);

$subject = 'Подтвердите подписку на новости ПрофиЛизинг';
$siteUrl = $scheme . $host . $base . '/';
$templatePath = __DIR__ . '/../email/subscribe-confirm.html';
if (is_file($templatePath)) {
    $body = (string)file_get_contents($templatePath);
    $body = str_replace(
        ['{{name}}', '{{confirm_url}}', '{{site_url}}'],
        [
            htmlspecialchars($name, ENT_QUOTES, 'UTF-8'),
            htmlspecialchars($confirmUrl, ENT_QUOTES, 'UTF-8'),
            htmlspecialchars($siteUrl, ENT_QUOTES, 'UTF-8')
        ],
        $body
    );
    $headers = "From: ПрофиЛизинг <info@profleasing.ru>\r\n"
        . "Reply-To: info@profleasing.ru\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/html; charset=utf-8\r\n";
} else {
    $body = "Здравствуйте, {$name}!\n\nПодтвердите подписку на новости ПрофиЛизинг по ссылке:\n{$confirmUrl}\n\nЕсли вы не подписывались, просто удалите это письмо.";
    $headers = "From: info@profleasing.ru\r\nContent-Type: text/plain; charset=utf-8\r\n";
}
@mail($email, $subject, $body, $headers);

echo json_encode([
    'success' => true,
    'message' => 'Проверьте почту и подтвердите подписку по ссылке из письма.'
], JSON_UNESCAPED_UNICODE);
