<?php
require_once 'config.php';
requireAuth();

$userId = $_SESSION['user_id'];
$action = $_GET['action'] ?? '';

if ($action === 'user_orders') {
    // Убедимся, что у активных договоров есть график платежей
    $stmt0 = $pdo->prepare("SELECT id FROM " . table('orders') . " WHERE user_id = ? AND status = 'active'");
    $stmt0->execute([$userId]);
    foreach ($stmt0->fetchAll() as $row) {
        ensurePaymentSchedule($pdo, $row['id']);
    }
    $stmt = $pdo->prepare("
        SELECT o.*, p.name as product_name,
            (SELECT s.due_date FROM " . table('payment_schedules') . " s
             WHERE s.order_id = o.id AND s.status = 'planned' ORDER BY s.period_no LIMIT 1) as next_payment_date,
            (SELECT s.amount FROM " . table('payment_schedules') . " s
             WHERE s.order_id = o.id AND s.status = 'planned' ORDER BY s.period_no LIMIT 1) as next_payment_amount,
            (SELECT COUNT(*) FROM " . table('payment_schedules') . " s
             WHERE s.order_id = o.id AND s.status = 'paid') as paid_installments,
            (SELECT COUNT(*) FROM " . table('payment_schedules') . " s
             WHERE s.order_id = o.id) as total_installments
        FROM " . table('orders') . " o
        JOIN " . table('products') . " p ON o.product_id = p.id
        WHERE o.user_id = ?
        ORDER BY o.id DESC
    ");
    $stmt->execute([$userId]);
    jsonResponse($stmt->fetchAll());
}
elseif ($action === 'create') {
    $input = json_decode(file_get_contents('php://input'), true);
    $items = $input['items'] ?? [];
    if (empty($items)) {
        jsonResponse(['success' => false, 'message' => 'Корзина пуста'], 400);
    }
    $errors = [];
    $pdo->beginTransaction();
    try {
        foreach ($items as $item) {
            $cart_id = (int)$item['cart_id'];
            $lease_term = (int)$item['lease_term'];
            $stmt = $pdo->prepare("
                SELECT c.product_id, p.price, p.advance_percent, p.residual_percent,
                       p.lease_term_min, p.lease_term_max, p.name as product_name
                FROM " . table('cart') . " c
                JOIN " . table('products') . " p ON c.product_id = p.id
                WHERE c.id = ? AND c.user_id = ?
            ");
            $stmt->execute([$cart_id, $userId]);
            $cartItem = $stmt->fetch();
            if (!$cartItem) {
                $errors[] = "Товар в корзине не найден";
                continue;
            }
            if ($lease_term < $cartItem['lease_term_min'] || $lease_term > $cartItem['lease_term_max']) {
                $errors[] = "Неверный срок лизинга для " . $cartItem['product_name'];
                continue;
            }

            // Блокируем строку товара, чтобы два пользователя не оформили его одновременно
            $stmtLock = $pdo->prepare("SELECT id FROM " . table('products') . " WHERE id = ? FOR UPDATE");
            $stmtLock->execute([$cartItem['product_id']]);

            // Один физический товар не может быть оформлен несколькими клиентами одновременно
            $stmtBusy = $pdo->prepare("
                SELECT id, status FROM " . table('orders') . "
                WHERE product_id = ? AND status IN ('new','approved','active','bought_out')
                LIMIT 1
            ");
            $stmtBusy->execute([$cartItem['product_id']]);
            $busy = $stmtBusy->fetch();
            if ($busy) {
                $errors[] = 'Товар "' . $cartItem['product_name'] . '" уже оформлен другим клиентом или находится в обработке';
                continue;
            }
            $price = (float)$cartItem['price'];
            $advance = $price * ((float)$cartItem['advance_percent'] / 100);
            $residual = $price * ((float)$cartItem['residual_percent'] / 100);
            $amount_to_lease = round($price - $advance - $residual, 2);
            if ($amount_to_lease <= 0) {
                $errors[] = "Некорректная стоимость лизинга для " . $cartItem['product_name'];
                continue;
            }
            $monthly_payment = round($amount_to_lease / $lease_term, 2);
            $contract_number = 'L-' . date('YmdHis') . '-' . bin2hex(random_bytes(4)) . '-' . $cartItem['product_id'];
            $total = $amount_to_lease; // сумма лизинговых платежей без аванса и остатка
            // start_date/end_date выставляются при активации договора администратором
            $stmt2 = $pdo->prepare("
                INSERT INTO " . table('orders') . "
                (user_id, product_id, contract_number, lease_term, monthly_payment, total_amount, status, start_date, end_date)
                VALUES (?, ?, ?, ?, ?, ?, 'new', NULL, NULL)
            ");
            $stmt2->execute([$userId, $cartItem['product_id'], $contract_number, $lease_term, $monthly_payment, $total]);
            $pdo->prepare("DELETE FROM " . table('cart') . " WHERE id = ? AND user_id = ?")->execute([$cart_id, $userId]);
        }
        if (!empty($errors)) {
            $pdo->rollBack();
            jsonResponse(['success' => false, 'message' => implode(', ', $errors)], 400);
        }
        $pdo->commit();
        jsonResponse(['success' => true]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Ошибка создания договора'], 500);
    }
}
elseif ($action === 'buyout') {
    $input = json_decode(file_get_contents('php://input'), true);
    $order_id = (int)($input['order_id'] ?? 0);

    $stmt = $pdo->prepare("SELECT id, total_amount, paid_amount, status FROM " . table('orders') . " WHERE id = ? AND user_id = ?");
    $stmt->execute([$order_id, $userId]);
    $order = $stmt->fetch();
    if (!$order) {
        jsonResponse(['success' => false, 'message' => 'Заказ не найден'], 404);
    }
    if ($order['status'] !== 'active') {
        jsonResponse(['success' => false, 'message' => 'Выкуп доступен только для активного договора'], 400);
    }

    ensurePaymentSchedule($pdo, $order_id);

    $remaining = round((float)$order['total_amount'] - (float)$order['paid_amount'], 2);
    if ($remaining < 0) $remaining = 0;

    $pdo->beginTransaction();
    try {
        if ($remaining > 0) {
            $stmt = $pdo->prepare("UPDATE " . table('payment_schedules') . " SET status = 'paid', paid_at = NOW() WHERE order_id = ? AND status = 'planned'");
            $stmt->execute([$order_id]);

            $stmt = $pdo->prepare("INSERT INTO " . table('payments') . " (order_id, amount) VALUES (?, ?)");
            $stmt->execute([$order_id, $remaining]);
        }

        $stmt = $pdo->prepare("UPDATE " . table('orders') . " SET paid_amount = total_amount, status = 'bought_out' WHERE id = ?");
        $stmt->execute([$order_id]);

        // Закрываем ожидающие запросы по этому договору
        $stmt = $pdo->prepare("UPDATE " . table('lease_requests') . " SET status = 'rejected' WHERE order_id = ? AND status = 'pending'");
        $stmt->execute([$order_id]);

        $pdo->commit();
        jsonResponse(['success' => true, 'buyout_amount' => $remaining]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Ошибка при оформлении выкупа'], 500);
    }
}
elseif ($action === 'request') {
    $input = json_decode(file_get_contents('php://input'), true);
    $order_id = (int)($input['order_id'] ?? 0);
    $type = $input['type'] ?? '';
    $months = isset($input['months']) ? (int)$input['months'] : null;

    if (!in_array($type, ['extend', 'return', 'buyout'], true)) {
        jsonResponse(['success' => false, 'message' => 'Неверный тип запроса'], 400);
    }

    $stmt = $pdo->prepare("SELECT id, status, end_date, lease_term FROM " . table('orders') . " WHERE id = ? AND user_id = ?");
    $stmt->execute([$order_id, $userId]);
    $order = $stmt->fetch();
    if (!$order) {
        jsonResponse(['success' => false, 'message' => 'Заказ не найден'], 404);
    }
    if (!in_array($order['status'], ['active', 'approved'], true)) {
        jsonResponse(['success' => false, 'message' => 'Запрос можно создать только для активного или одобренного договора'], 400);
    }

    if ($type === 'extend') {
        if ($months === null || $months < 1 || $months > 60) {
            jsonResponse(['success' => false, 'message' => 'Укажите срок продления от 1 до 60 месяцев'], 400);
        }
    } else {
        $months = null;
    }

    $stmt = $pdo->prepare("SELECT id, request_type FROM " . table('lease_requests') . " WHERE order_id = ? AND status = 'pending' LIMIT 1");
    $stmt->execute([$order_id]);
    $pending = $stmt->fetch();
    if ($pending) {
        $labels = ['extend' => 'продление', 'return' => 'возврат', 'buyout' => 'выкуп'];
        $label = $labels[$pending['request_type']] ?? 'запрос';
        jsonResponse(['success' => false, 'message' => 'По этому договору уже есть запрос, ожидающий решения администратора (' . $label . ')'], 400);
    }

    $stmt = $pdo->prepare("INSERT INTO " . table('lease_requests') . " (order_id, request_type, requested_months) VALUES (?, ?, ?)");
    $stmt->execute([$order_id, $type, $months]);
    jsonResponse(['success' => true]);
}
else {
    jsonResponse(['error' => 'Неизвестное действие'], 400);
}