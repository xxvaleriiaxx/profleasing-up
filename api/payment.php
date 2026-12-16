<?php
require_once 'config.php';
requireAuth();

$userId = $_SESSION['user_id'];
$action = $_GET['action'] ?? '';

if ($action === 'make') {
    $input = json_decode(file_get_contents('php://input'), true);
    $order_id = (int)($input['order_id'] ?? 0);

    $stmt = $pdo->prepare("SELECT id, total_amount, paid_amount, status FROM " . table('orders') . " WHERE id = ? AND user_id = ?");
    $stmt->execute([$order_id, $userId]);
    $order = $stmt->fetch();
    if (!$order) jsonResponse(['success' => false, 'message' => 'Заказ не найден'], 404);
    if ($order['status'] !== 'active') jsonResponse(['success' => false, 'message' => 'Договор не активен'], 400);

    ensurePaymentSchedule($pdo, $order_id);

    $stmt = $pdo->prepare("SELECT * FROM " . table('payment_schedules') . " WHERE order_id = ? AND status = 'planned' ORDER BY period_no LIMIT 1");
    $stmt->execute([$order_id]);
    $sched = $stmt->fetch();
    if (!$sched) {
        jsonResponse(['success' => false, 'message' => 'Все платежи по договору уже внесены'], 400);
    }

    $paymentAmount = round((float)$sched['amount'], 2);
    $remaining = round((float)$order['total_amount'] - (float)$order['paid_amount'], 2);
    if ($remaining <= 0) {
        jsonResponse(['success' => false, 'message' => 'Договор уже полностью оплачен'], 400);
    }
    if ($paymentAmount > $remaining) $paymentAmount = $remaining;
    if ($paymentAmount <= 0) {
        jsonResponse(['success' => false, 'message' => 'Некорректная сумма платежа'], 400);
    }

    $new_paid = round((float)$order['paid_amount'] + $paymentAmount, 2);
    write_log("Платеж: order_id=$order_id, период={$sched['period_no']}, amount=$paymentAmount, new_paid=$new_paid");

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("UPDATE " . table('payment_schedules') . " SET status = 'paid', paid_at = NOW() WHERE id = ?");
        $stmt->execute([$sched['id']]);

        $stmt = $pdo->prepare("UPDATE " . table('orders') . " SET paid_amount = ? WHERE id = ?");
        $stmt->execute([$new_paid, $order_id]);

        $stmt = $pdo->prepare("INSERT INTO " . table('payments') . " (order_id, amount) VALUES (?, ?)");
        $stmt->execute([$order_id, $paymentAmount]);

        $stmt = $pdo->prepare("SELECT due_date, amount FROM " . table('payment_schedules') . " WHERE order_id = ? AND status = 'planned' ORDER BY period_no LIMIT 1");
        $stmt->execute([$order_id]);
        $next = $stmt->fetch();

        $pdo->commit();
        jsonResponse([
            'success' => true,
            'new_paid' => $new_paid,
            'accepted_amount' => $paymentAmount,
            'remaining' => round(max(((float)$order['total_amount'] - $new_paid), 0), 2),
            'period_no' => (int)$sched['period_no'],
            'next_due_date' => $next ? $next['due_date'] : null,
            'next_amount' => $next ? (float)$next['amount'] : null
        ]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        write_log('Ошибка платежа: ' . $e->getMessage());
        jsonResponse(['success' => false, 'message' => 'Ошибка при проведении платежа'], 500);
    }
}
elseif ($action === 'history') {
    $input = json_decode(file_get_contents('php://input'), true);
    $order_id = (int)($input['order_id'] ?? 0);
    if ($order_id <= 0) {
        $stmt = $pdo->prepare("
            SELECT p.*, o.contract_number, pr.name as product_name
            FROM " . table('payments') . " p
            JOIN " . table('orders') . " o ON p.order_id = o.id
            JOIN " . table('products') . " pr ON o.product_id = pr.id
            WHERE o.user_id = ?
            ORDER BY p.payment_date DESC
        ");
        $stmt->execute([$userId]);
    } else {
        write_log("История платежей: order_id=$order_id, user_id=$userId");
        $stmt = $pdo->prepare("
            SELECT p.*, o.contract_number, pr.name as product_name
            FROM " . table('payments') . " p
            JOIN " . table('orders') . " o ON p.order_id = o.id
            JOIN " . table('products') . " pr ON o.product_id = pr.id
            WHERE p.order_id = ? AND o.user_id = ?
            ORDER BY p.payment_date DESC
        ");
        $stmt->execute([$order_id, $userId]);
    }
    $payments = $stmt->fetchAll();
    jsonResponse($payments);
}
else {
    jsonResponse(['error' => 'Неизвестное действие'], 400);
}