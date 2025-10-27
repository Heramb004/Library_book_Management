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
    $name = $conn->real_escape_string($input['name']);
    $email = $conn->real_escape_string($input['email']);
    $phone = $conn->real_escape_string($input['phone'] ?? '');
    $department = $conn->real_escape_string($input['department'] ?? '');
    
    // Generate unique student ID
    $student_id = 'S' . str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    
    // Check if student_id already exists
    $check_sql = "SELECT student_id FROM students WHERE student_id = '$student_id'";
    $check_result = $conn->query($check_sql);
    
    if ($check_result->num_rows > 0) {
        // If exists, generate new ID
        $student_id = 'S' . str_pad(rand(1000, 9999), 4, '0', STR_PAD_LEFT);
    }
    
    // Insert into database
    $sql = "INSERT INTO students (student_id, name, email, phone, department) 
            VALUES ('$student_id', '$name', '$email', '$phone', '$department')";
    
    if ($conn->query($sql) === TRUE) {
        echo json_encode(['success' => true, 'message' => 'Student added successfully', 'student_id' => $student_id]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error adding student: ' . $conn->error]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}

$conn->close();
?>