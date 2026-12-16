<?php
require_once 'config.php';
requireAdmin();

$action = $_GET['action'] ?? '';

// Договоры
if ($action === 'get_orders') {
    $stmt = $pdo->query("
        SELECT o.*, u.name as user_name, u.email as user_email, p.name as product_name
        FROM " . table('orders') . " o
        JOIN " . table('users') . " u ON o.user_id = u.id
        JOIN " . table('products') . " p ON o.product_id = p.id
        ORDER BY o.id DESC
    ");
    jsonResponse($stmt->fetchAll());
}
elseif ($action === 'update_order') {
    $input = json_decode(file_get_contents('php://input'), true);
    $order_id = (int)($input['order_id'] ?? 0);
    $status = $input['status'] ?? '';
    $end_date = $input['end_date'] ?? null;
    if ($order_id <= 0) {
        jsonResponse(['success' => false, 'message' => 'Не указан договор'], 400);
    }
    $allowed = ['new', 'approved', 'active', 'returned', 'bought_out', 'expired'];
    if (!in_array($status, $allowed)) {
        jsonResponse(['success' => false, 'message' => 'Недопустимый статус'], 400);
    }
    $stmt = $pdo->prepare("SELECT id, product_id, status, start_date, end_date, lease_term FROM " . table('orders') . " WHERE id = ?");
    $stmt->execute([$order_id]);
    $order = $stmt->fetch();
    if (!$order) {
        write_log("Обновление договора: договор не найден, order_id=$order_id");
        jsonResponse(['success' => false, 'message' => 'Договор не найден'], 404);
    }

    // Нельзя активировать/одобрить договор, если этот товар уже занят другим действующим договором
    if (in_array($status, ['new', 'approved', 'active'], true)) {
        $stmtBusy = $pdo->prepare("SELECT id FROM " . table('orders') . " WHERE product_id = ? AND id <> ? AND status IN ('new','approved','active','bought_out') LIMIT 1");
        $stmtBusy->execute([$order['product_id'], $order_id]);
        if ($stmtBusy->fetch()) {
            jsonResponse(['success' => false, 'message' => 'Нельзя сделать договор активным: товар уже занят в другом договоре'], 400);
        }
    }
    write_log("Обновление договора: order_id=$order_id, status=$status");
    $manualEndDate = null;
    if ($end_date && DateTime::createFromFormat('Y-m-d', $end_date) !== false) {
        $manualEndDate = $end_date;
    }

    $newStartDate = $order['start_date'];
    $newEndDate = $order['end_date'];

    // Автоматические даты при активации (админ может переопределить дату окончания вручную)
    if ($status === 'active') {
        if (empty($newStartDate)) {
            $newStartDate = date('Y-m-d');
        }
        if ($manualEndDate) {
            $newEndDate = $manualEndDate;
        } elseif (empty($newEndDate)) {
            $months = max(1, (int)$order['lease_term']);
            $dt = new DateTime($newStartDate);
            $dt->modify('+' . $months . ' months');
            $newEndDate = $dt->format('Y-m-d');
        }
    } else {
        if ($manualEndDate) {
            $newEndDate = $manualEndDate;
        }
    }

    $update = "UPDATE " . table('orders') . " SET status = ?, start_date = ?, end_date = ? WHERE id = ?";
    $stmt = $pdo->prepare($update);
    $stmt->execute([$status, $newStartDate, $newEndDate, $order_id]);
    if ($status === 'active') {
        ensurePaymentSchedule($pdo, $order_id);
    }
    jsonResponse(['success' => true]);
}

// Товары
elseif ($action === 'get_products') {
    $stmt = $pdo->query("SELECT * FROM " . table('products') . " ORDER BY id DESC");
    jsonResponse($stmt->fetchAll());
}
elseif ($action === 'delete_product') {
    $input = json_decode(file_get_contents('php://input'), true);
    $product_id = (int)($input['product_id'] ?? 0);
    if ($product_id <= 0) jsonResponse(['success' => false, 'message' => 'Не указан товар'], 400);

    $stmt = $pdo->prepare("SELECT COUNT(*) FROM " . table('orders') . " WHERE product_id = ?");
    $stmt->execute([$product_id]);
    $ordersCount = (int)$stmt->fetchColumn();

    $pdo->prepare("DELETE FROM " . table('cart') . " WHERE product_id = ?")->execute([$product_id]);
    $pdo->prepare("DELETE FROM " . table('favorites') . " WHERE product_id = ?")->execute([$product_id]);

    if ($ordersCount > 0) {
        // Нельзя удалять товар с договорами (история платежей). Делаем soft-delete.
        $stmt = $pdo->prepare("UPDATE " . table('products') . " SET status = 0 WHERE id = ?");
        $stmt->execute([$product_id]);
        jsonResponse(['success' => true, 'mode' => 'archived', 'message' => 'Товар скрыт из каталога, так как по нему есть договоры']);
    }

    // Удаляем файл изображения, если это не placeholder
    $stmt = $pdo->prepare("SELECT image FROM " . table('products') . " WHERE id = ?");
    $stmt->execute([$product_id]);
    $img = $stmt->fetchColumn();
    $stmt = $pdo->prepare("DELETE FROM " . table('products') . " WHERE id = ?");
    $stmt->execute([$product_id]);
    if ($img && $img !== 'placeholder.jpg') {
        $file = __DIR__ . '/../uploads/' . basename($img);
        if (is_file($file)) @unlink($file);
    }
    jsonResponse(['success' => true, 'mode' => 'deleted']);
}
elseif ($action === 'save_product_with_image') {
    $id = (int)($_POST['id'] ?? 0);
    $name = trim($_POST['name'] ?? '');
    $description = trim($_POST['description'] ?? '');
    $price = (float)($_POST['price'] ?? 0);
    $monthly_payment = (float)($_POST['monthly_payment'] ?? 0);
    $lease_term_min = (int)($_POST['lease_term_min'] ?? 0);
    $lease_term_max = (int)($_POST['lease_term_max'] ?? 0);
    $status = (int)($_POST['status'] ?? 1);
    $advance_percent = (float)($_POST['advance_percent'] ?? 0);
    $residual_percent = (float)($_POST['residual_percent'] ?? 0);

    if ($name === '' || $price <= 0 || $monthly_payment < 0 || $lease_term_min <= 0 ||
        $lease_term_max < $lease_term_min || $advance_percent < 0 || $residual_percent < 0 ||
        $advance_percent + $residual_percent >= 100) {
        jsonResponse(['success' => false, 'message' => 'Некорректные параметры товара'], 400);
    }

    $imageName = $_POST['existing_image'] ?? 'placeholder.jpg';
    $image_url = trim($_POST['image_url'] ?? '');
    if (!empty($image_url) && filter_var($image_url, FILTER_VALIDATE_URL)) {
        $scheme = strtolower((string)parse_url($image_url, PHP_URL_SCHEME));
        if (in_array($scheme, ['http', 'https'], true)) {
            $uploadDir = __DIR__ . '/../uploads/';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
            $ext = pathinfo(parse_url($image_url, PHP_URL_PATH), PATHINFO_EXTENSION);
            if (!in_array(strtolower($ext), ['jpg','jpeg','png','webp'])) $ext = 'jpg';
            $newName = uniqid() . '.' . $ext;
            $fileContent = @file_get_contents($image_url);
            if ($fileContent !== false) {
                file_put_contents($uploadDir . $newName, $fileContent);
                chmod($uploadDir . $newName, 0644);
                $imageName = $newName;
                if ($id > 0 && isset($_POST['existing_image']) && $_POST['existing_image'] != 'placeholder.jpg') {
                    $oldFile = $uploadDir . basename($_POST['existing_image']);
                    if (file_exists($oldFile)) unlink($oldFile);
                }
            } else {
                jsonResponse(['success' => false, 'message' => 'Не удалось загрузить изображение по URL'], 400);
            }
        } else {
            jsonResponse(['success' => false, 'message' => 'Поддерживаются только http и https'], 400);
        }
    }
    elseif (isset($_FILES['image_file']) && $_FILES['image_file']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = __DIR__ . '/../uploads/';
        if (!is_dir($uploadDir)) mkdir($uploadDir, 0755, true);
        $ext = strtolower((string)pathinfo($_FILES['image_file']['name'], PATHINFO_EXTENSION));
        $allowed = ['jpg', 'jpeg', 'png', 'webp'];
        $maxSize = 5 * 1024 * 1024; // 5 MB
        if (!in_array($ext, $allowed, true)) {
            jsonResponse(['success' => false, 'message' => 'Недопустимый формат изображения'], 400);
        }
        if ((int)$_FILES['image_file']['size'] > $maxSize) {
            jsonResponse(['success' => false, 'message' => 'Файл изображения слишком большой (макс. 5 МБ)'], 400);
        }
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = $finfo ? finfo_file($finfo, $_FILES['image_file']['tmp_name']) : '';
        if ($finfo) finfo_close($finfo);
        $allowedMime = ['image/jpeg', 'image/png', 'image/webp'];
        if ($mime && !in_array($mime, $allowedMime, true)) {
            jsonResponse(['success' => false, 'message' => 'Недопустимый тип файла'], 400);
        }
        $newName = uniqid('prod_', true) . '.' . $ext;
        if (move_uploaded_file($_FILES['image_file']['tmp_name'], $uploadDir . $newName)) {
            @chmod($uploadDir . $newName, 0644);
            $imageName = $newName;
            if ($id > 0 && isset($_POST['existing_image']) && $_POST['existing_image'] != 'placeholder.jpg') {
                $oldFile = $uploadDir . basename($_POST['existing_image']);
                if (is_file($oldFile)) @unlink($oldFile);
            }
        }
    }
    else if ($id == 0 && empty($_POST['existing_image'])) {
        $imageName = 'placeholder.jpg';
    }
    
    if ($id > 0) {
        $stmt = $pdo->prepare("UPDATE " . table('products') . " 
            SET name=?, description=?, price=?, monthly_payment=?, 
                lease_term_min=?, lease_term_max=?, image=?, status=?,
                advance_percent=?, residual_percent=?
            WHERE id=?");
        $stmt->execute([$name, $description, $price, $monthly_payment, 
            $lease_term_min, $lease_term_max, $imageName, $status,
            $advance_percent, $residual_percent, $id]);
        jsonResponse(['success' => true, 'id' => $id]);
    } else {
        $stmt = $pdo->prepare("INSERT INTO " . table('products') . " 
            (name, description, price, monthly_payment, lease_term_min, lease_term_max, image, status, advance_percent, residual_percent) 
            VALUES (?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([$name, $description, $price, $monthly_payment, 
            $lease_term_min, $lease_term_max, $imageName, $status,
            $advance_percent, $residual_percent]);
        jsonResponse(['success' => true, 'id' => $pdo->lastInsertId()]);
    }
}

// Запросы клиентов
elseif ($action === 'get_requests') {
    $stmt = $pdo->query("
        SELECT r.*, o.contract_number, o.status as order_status, o.end_date as order_end_date,
               u.name as user_name, p.name as product_name
        FROM " . table('lease_requests') . " r
        JOIN " . table('orders') . " o ON r.order_id = o.id
        JOIN " . table('users') . " u ON o.user_id = u.id
        JOIN " . table('products') . " p ON o.product_id = p.id
        ORDER BY r.created_at DESC
    ");
    jsonResponse($stmt->fetchAll());
}
elseif ($action === 'update_request') {
    $input = json_decode(file_get_contents('php://input'), true);
    $request_id = (int)($input['request_id'] ?? 0);
    $status = $input['status'] ?? '';
    if (!in_array($status, ['pending', 'approved', 'rejected'], true)) {
        jsonResponse(['success' => false, 'message' => 'Недопустимый статус запроса'], 400);
    }

    $stmt = $pdo->prepare("
        SELECT r.id, r.order_id, r.request_type, r.requested_months, r.status AS old_status, o.end_date, o.status AS order_status
        FROM " . table('lease_requests') . " r
        JOIN " . table('orders') . " o ON r.order_id = o.id
        WHERE r.id = ?
    ");
    $stmt->execute([$request_id]);
    $req = $stmt->fetch();
    if (!$req) jsonResponse(['success' => false, 'message' => 'Запрос не найден'], 404);

    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare("UPDATE " . table('lease_requests') . " SET status = ? WHERE id = ?");
        $stmt->execute([$status, $request_id]);

        // При одобрении применяем действие к договору (простая бизнес-логика для учебного проекта)
        if ($status === 'approved' && $req['old_status'] !== 'approved') {
            // Остальные ожидающие запросы по этому же договору закрываем как отклонённые
            $stmtRej = $pdo->prepare("UPDATE " . table('lease_requests') . " SET status = 'rejected' WHERE order_id = ? AND id <> ? AND status = 'pending'");
            $stmtRej->execute([$req['order_id'], $request_id]);
            if ($req['request_type'] === 'extend') {
                $months = (int)($req['requested_months'] ?? 0);
                if ($months > 0) {
                    $today = date('Y-m-d');
                    $baseDate = (!empty($req['end_date']) && $req['end_date'] > $today) ? $req['end_date'] : $today;
                    $stmt = $pdo->prepare("
                        UPDATE " . table('orders') . "
                        SET end_date = DATE_ADD(?, INTERVAL ? MONTH),
                            status = 'active',
                            lease_term = lease_term + ?,
                            total_amount = ROUND(total_amount + monthly_payment * ?, 2),
                            start_date = IFNULL(start_date, CURDATE())
                        WHERE id = ?
                    ");
                    $stmt->execute([$baseDate, $months, $months, $months, $req['order_id']]);
                    ensurePaymentSchedule($pdo, $req['order_id']);
                }
            } elseif ($req['request_type'] === 'return') {
                $stmt = $pdo->prepare("UPDATE " . table('orders') . " SET status = 'returned' WHERE id = ?");
                $stmt->execute([$req['order_id']]);
            } elseif ($req['request_type'] === 'buyout') {
                $stmt = $pdo->prepare("SELECT total_amount, paid_amount FROM " . table('orders') . " WHERE id = ?");
                $stmt->execute([$req['order_id']]);
                $boOrder = $stmt->fetch();
                if ($boOrder) {
                    $remaining = round((float)$boOrder['total_amount'] - (float)$boOrder['paid_amount'], 2);
                    if ($remaining > 0) {
                        $stmt = $pdo->prepare("INSERT INTO " . table('payments') . " (order_id, amount) VALUES (?, ?)");
                        $stmt->execute([$req['order_id'], $remaining]);
                    }
                    $stmt = $pdo->prepare("UPDATE " . table('payment_schedules') . " SET status = 'paid', paid_at = NOW() WHERE order_id = ? AND status = 'planned'");
                    $stmt->execute([$req['order_id']]);
                    $stmt = $pdo->prepare("UPDATE " . table('orders') . " SET paid_amount = total_amount, status = 'bought_out' WHERE id = ?");
                    $stmt->execute([$req['order_id']]);
                }
            }
        }

        $pdo->commit();
        jsonResponse(['success' => true]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        jsonResponse(['success' => false, 'message' => 'Ошибка при обновлении запроса'], 500);
    }
}

// Платежи для админа
elseif ($action === 'get_payments_for_order') {
    $input = json_decode(file_get_contents('php://input'), true);
    $order_id = (int)($input['order_id'] ?? 0);
    $stmt = $pdo->prepare("
        SELECT p.*, o.contract_number, pr.name as product_name
        FROM " . table('payments') . " p
        JOIN " . table('orders') . " o ON p.order_id = o.id
        JOIN " . table('products') . " pr ON o.product_id = pr.id
        WHERE p.order_id = ?
        ORDER BY p.payment_date DESC
    ");
    $stmt->execute([$order_id]);
    jsonResponse($stmt->fetchAll());
}

else {
    jsonResponse(['error' => 'Неизвестное действие'], 400);
}