<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'db_connection.php';

$db = new Database();
$conn = $db->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sql = "SELECT s.*, 
                   COUNT(CASE WHEN ir.status = 'Active' THEN 1 END) as active_books
            FROM students s 
            LEFT JOIN issue_records ir ON s.student_id = ir.student_id 
            GROUP BY s.student_id 
            ORDER BY s.name";
    $result = $conn->query($sql);
    
    $students = [];
    if ($result->num_rows > 0) {
        while($row = $result->fetch_assoc()) {
            $students[] = $row;
        }
    }
    
    echo json_encode(['success' => true, 'students' => $students]);
}

$conn->close();
?>