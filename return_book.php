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
    $book_id = $conn->real_escape_string($input['book_id']);
    $return_date = date('Y-m-d');
    
    // Update book status
    $update_book = "UPDATE books SET status = 'Available' WHERE book_id = '$book_id'";
    $book_updated = $conn->query($update_book);
    
    if (!$book_updated) {
        echo json_encode(['success' => false, 'message' => 'Error updating book status: ' . $conn->error]);
        exit;
    }
    
    // Update issue record
    $update_record = "UPDATE issue_records SET status = 'Returned', return_date = '$return_date' 
                     WHERE student_id = '$student_id' AND book_id = '$book_id' AND status = 'Active'";
    
    if ($conn->query($update_record) === TRUE) {
        if ($conn->affected_rows > 0) {
            echo json_encode(['success' => true, 'message' => 'Book returned successfully']);
        } else {
            echo json_encode(['success' => false, 'message' => 'No active issue record found']);
        }
    } else {
        echo json_encode(['success' => false, 'message' => 'Error returning book: ' . $conn->error]);
    }
}

$conn->close();
?>