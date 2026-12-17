<?php
header('Content-Type: text/html; charset=utf-8');
$email = mb_strtolower(trim((string)($_GET['email'] ?? '')));
$token = trim((string)($_GET['token'] ?? ''));
$ok = false;
if ($email !== '' && $token !== '') {
    $file = __DIR__ . '/storage/subscribers.json';
    if (is_file($file)) {
        $list = json_decode((string)file_get_contents($file), true);
        if (is_array($list)) {
            foreach ($list as &$item) {
                if (($item['email'] ?? '') === $email && ($item['token'] ?? '') === $token) {
                    $item['status'] = 'confirmed';
                    $item['confirmed_at'] = date('c');
                    $ok = true;
                    break;
                }
            }
            unset($item);
            if ($ok) {
                file_put_contents($file, json_encode($list, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT), LOCK_EX);
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Подтверждение подписки — ПрофиЛизинг</title>
<style>
body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#f5f7fa;color:#1e2a36;line-height:1.6}
.box{max-width:640px;margin:60px auto;background:#fff;border:1px solid #e1e8f0;border-radius:18px;padding:36px 40px}
h1{font-size:28px;margin:0 0 14px;color:#1f4e79}
p{margin:0 0 14px;font-size:16px}
a.btn{display:inline-block;background:#0077B6;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:700;margin-top:8px}
</style>
</head>
<body>
<div class="box">
<?php if ($ok): ?>
    <h1>Подписка подтверждена</h1>
    <p>Спасибо! Теперь вы будете получать новости ПрофиЛизинг раз в две недели.</p>
<?php else: ?>
    <h1>Ссылка недействительна</h1>
    <p>Не удалось подтвердить подписку. Возможно, ссылка уже использована или устарела.</p>
<?php endif; ?>
<p><a class="btn" href="index.html#/">Вернуться на сайт</a></p>
</div>
</body>
</html>
