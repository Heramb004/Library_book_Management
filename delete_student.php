<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'db_connection.php';

$db = new Database();
$conn = $db->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $student_id = $conn->real_escape_string($input['student_id']);
    
    // Check if student has active book issues
    $check_issues = "SELECT COUNT(*) as active_count FROM issue_records 
                    WHERE student_id = '$student_id' AND status = 'Active'";
    $result = $conn->query($check_issues);
    $row = $result->fetch_assoc();
    
    if ($row['active_count'] > 0) {
        echo json_encode(['success' => false, 'message' => 'Cannot delete student with active book issues']);
        exit;
    }
    
    $sql = "DELETE FROM students WHERE student_id = '$student_id'";
    
    if ($conn->query($sql) === TRUE) {
        if ($conn->affected_rows > 0) {
            echo json_encode(['success' => true, 'message' => 'Student deleted successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Student not found']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Error deleting student: ' . $conn->error]);
    }
}

$conn->close();
?>