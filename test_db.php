<?php
require_once 'db_connection.php';

// Prefer the JSON error helper when available
if (!function_exists('_send_json_error_response')) {
    function _send_json_error_response($code = 500, $message = 'Internal Server Error', $details = null) {
        if (!headers_sent()) {
            header('Content-Type: application/json');
            http_response_code($code);
        }
        $payload = ['success' => false, 'message' => $message];
        if ($details !== null) $payload['details'] = $details;
        echo json_encode($payload);
    }
}

try {
    $db = new Database();
    $conn = $db->getConnection();

    if ($conn->connect_error) {
        _send_json_error_response(500, 'Connection failed: ' . $conn->connect_error);
        exit;
    }

    $version = $conn->server_info;
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'message' => 'Connected to MySQL', 'server_info' => $version]);
} catch (Exception $e) {
    _send_json_error_response(500, 'Exception: ' . $e->getMessage());
}

?>