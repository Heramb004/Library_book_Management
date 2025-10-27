<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'db_connection.php';

$db = new Database();
$conn = $db->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get JSON data from request
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Sanitize inputs
    $title = $conn->real_escape_string($input['title']);
    $author = $conn->real_escape_string($input['author']);
    $isbn = $conn->real_escape_string($input['isbn']);
    $category = $conn->real_escape_string($input['category']);
    $year = intval($input['year']);
    
    // Generate unique book ID
    $book_id = 'B' . str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    
    // Check if book_id already exists
    $check_sql = "SELECT book_id FROM books WHERE book_id = '$book_id'";
    $check_result = $conn->query($check_sql);
    
    if ($check_result->num_rows > 0) {
        // If exists, generate new ID
        $book_id = 'B' . str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    }
    
    // Insert into database
    $sql = "INSERT INTO books (book_id, title, author, isbn, category, publication_year) 
            VALUES ('$book_id', '$title', '$author', '$isbn', '$category', $year)";
    
    if ($conn->query($sql) === TRUE) {
        echo json_encode(['success' => true, 'message' => 'Book added successfully', 'book_id' => $book_id]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error adding book: ' . $conn->error]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}

$conn->close();
?>