<?php
require_once __DIR__ . '/config.php';

header('Content-Type: application/json');

$db = get_db_connection();
$token = trim($_GET['token'] ?? $_POST['token'] ?? '');

if (empty($token)) {
    echo json_encode(['status' => 'INVALID', 'message' => 'Missing token']);
    exit;
}

// 1. Fetch Invitation
$stmt = $db->prepare("SELECT i.*, g.name as guest_name, g.category, e.name as event_name, e.venue FROM invitations i JOIN guests g ON i.guest_id = g.id JOIN events e ON i.event_id = e.id WHERE i.token_raw = ? LIMIT 1");
$stmt->execute([$token]);
$inv = $stmt->fetch();

if (!$inv) {
    echo json_encode(['status' => 'INVALID', 'message' => 'Invitation token not recognized.']);
    exit;
}

if ($inv['status'] === 'REVOKED') {
    echo json_encode(['status' => 'REVOKED', 'message' => 'Invitation revoked.', 'guestName' => $inv['guest_name']]);
    exit;
}

if ($inv['status'] === 'CHECKED_IN') {
    $stmtC = $db->prepare("SELECT c.*, u.name as staff_name, ent.name as entrance_name FROM check_ins c LEFT JOIN users u ON c.staff_id = u.id LEFT JOIN entrances ent ON c.entrance_id = ent.id WHERE c.invitation_id = ? LIMIT 1");
    $stmtC->execute([$inv['id']]);
    $chk = $stmtC->fetch();

    echo json_encode([
        'status' => 'ALREADY_CHECKED_IN',
        'message' => 'Guest already checked in.',
        'guestName' => $inv['guest_name'],
        'seats' => $inv['seats'],
        'checkedInAt' => $chk['checked_in_at'] ?? $inv['updated_at'],
        'entranceName' => $chk['entrance_name'] ?? 'Main Entrance',
        'staffName' => $chk['staff_name'] ?? 'Staff',
    ]);
    exit;
}

// Handle Check-In Action
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    require_auth();

    try {
        $db->beginTransaction();

        // Atomic Status Update
        $stmtUpd = $db->prepare("UPDATE invitations SET status = 'CHECKED_IN' WHERE id = ? AND status = 'VALID'");
        $stmtUpd->execute([$inv['id']]);

        if ($stmtUpd->rowCount() === 1) {
            $entrance_id = $_SESSION['entrance_id'] ?? 1;
            $staff_id = $_SESSION['user_id'] ?? 1;

            $stmtIns = $db->prepare("INSERT INTO check_ins (invitation_id, staff_id, entrance_id, device_info, ip_address) VALUES (?, ?, ?, ?, ?)");
            $stmtIns->execute([$inv['id'], $staff_id, $entrance_id, $_SERVER['HTTP_USER_AGENT'] ?? '', $_SERVER['REMOTE_ADDR'] ?? '']);

            $db->commit();

            echo json_encode([
                'status' => 'APPROVED',
                'message' => 'ENTRY APPROVED',
                'guestName' => $inv['guest_name'],
                'seats' => $inv['seats'],
                'checkedInAt' => date('Y-m-d H:i:s'),
            ]);
            exit;
        } else {
            $db->rollBack();
            echo json_encode(['status' => 'ALREADY_CHECKED_IN', 'message' => 'Guest checked in simultaneously by another gate operator.']);
            exit;
        }
    } catch (Exception $e) {
        $db->rollBack();
        echo json_encode(['status' => 'ERROR', 'message' => 'Database transaction failed.']);
        exit;
    }
}

// GET Valid status
echo json_encode([
    'status' => 'VALID',
    'invitationId' => $inv['id'],
    'guestName' => $inv['guest_name'],
    'invitationNumber' => $inv['invitation_number'],
    'invitationType' => $inv['invitation_type'],
    'seats' => $inv['seats'],
    'category' => $inv['category'],
    'venue' => $inv['venue'],
]);
