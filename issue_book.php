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
    $student_name = $conn->real_escape_string($input['student_name']);
    $book_id = $conn->real_escape_string($input['book_id']);
    $due_date = $conn->real_escape_string($input['due_date']);
    $issue_date = date('Y-m-d');
    
    // Check if book exists and is available
    $check_book = "SELECT * FROM books WHERE book_id = '$book_id' AND status = 'Available'";
    $book_result = $conn->query($check_book);
    
    if ($book_result->num_rows === 0) {
        echo json_encode(['success' => false, 'message' => 'Book not found or already issued']);
        exit;
    }
    
    $book = $book_result->fetch_assoc();
    $book_title = $book['title'];
    
    // Check if student exists, if not create
    $check_student = "SELECT * FROM students WHERE student_id = '$student_id'";
    $student_result = $conn->query($check_student);
    
    if ($student_result->num_rows === 0) {
        $insert_student = "INSERT INTO students (student_id, name) VALUES ('$student_id', '$student_name')";
        if (!$conn->query($insert_student)) {
            echo json_encode(['success' => false, 'message' => 'Error creating student: ' . $conn->error]);
            exit;
        }
    }
    
    // Update book status
    $update_book = "UPDATE books SET status = 'Issued' WHERE book_id = '$book_id'";
    if (!$conn->query($update_book)) {
        echo json_encode(['success' => false, 'message' => 'Error updating book status: ' . $conn->error]);
        exit;
    }
    
    // Create issue record
    $insert_record = "INSERT INTO issue_records (student_id, student_name, book_id, book_title, issue_date, due_date) 
                     VALUES ('$student_id', '$student_name', '$book_id', '$book_title', '$issue_date', '$due_date')";
    
    if ($conn->query($insert_record) === TRUE) {
        echo json_encode(['success' => true, 'message' => 'Book issued successfully']);
    } else {
        // Rollback book status update
        $update_book = "UPDATE books SET status = 'Available' WHERE book_id = '$book_id'";
        $conn->query($update_book);
        
        echo json_encode(['success' => false, 'message' => 'Error issuing book: ' . $conn->error]);
    }
}

$conn->close();
?>