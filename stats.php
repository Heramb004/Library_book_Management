<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'db_connection.php';

$db = new Database();
$conn = $db->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Total books
    $total_books = $conn->query("SELECT COUNT(*) as count FROM books")->fetch_assoc()['count'];
    
    // Available books
    $available_books = $conn->query("SELECT COUNT(*) as count FROM books WHERE status = 'Available'")->fetch_assoc()['count'];
    
    // Total students
    $total_students = $conn->query("SELECT COUNT(*) as count FROM students")->fetch_assoc()['count'];
    
    // Active issues
    $active_issues = $conn->query("SELECT COUNT(*) as count FROM issue_records WHERE status = 'Active'")->fetch_assoc()['count'];
    
    // Overdue books
    $overdue_books = $conn->query("SELECT COUNT(*) as count FROM issue_records WHERE status = 'Active' AND due_date < CURDATE()")->fetch_assoc()['count'];
    
    // Utilization rate
    $utilization_rate = $total_books > 0 ? round(($active_issues / $total_books) * 100) : 0;
    
    $stats = [
        'total_books' => $total_books,
        'available_books' => $available_books,
        'total_students' => $total_students,
        'active_issues' => $active_issues,
        'overdue_books' => $overdue_books,
        'utilization_rate' => $utilization_rate
    ];
    
    echo json_encode(['success' => true, 'stats' => $stats]);
}

$conn->close();
?>