<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Database configuration
$host = 'localhost';
$username = 'root';
$password = '';
$database = 'library_management';

// Create connection
$conn = new mysqli($host, $username, $password);

// Check connection
if ($conn->connect_error) {
    die(json_encode(['success' => false, 'message' => 'Connection failed: ' . $conn->connect_error]));
}

// Create database if not exists
$sql = "CREATE DATABASE IF NOT EXISTS $database";
if ($conn->query($sql) === TRUE) {
    $conn->select_db($database);
    
    // Create books table
    $books_table = "CREATE TABLE IF NOT EXISTS books (
        id INT AUTO_INCREMENT PRIMARY KEY,
        book_id VARCHAR(50) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        author VARCHAR(255) NOT NULL,
        isbn VARCHAR(50) NOT NULL,
        category VARCHAR(100) NOT NULL,
        publication_year INT NOT NULL,
        status ENUM('Available', 'Issued', 'Reserved') DEFAULT 'Available',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )";
    
    // Create students table
    $students_table = "CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        department VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )";
    
    // Create issue_records table
    $records_table = "CREATE TABLE IF NOT EXISTS issue_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id VARCHAR(50) NOT NULL,
        student_name VARCHAR(255) NOT NULL,
        book_id VARCHAR(50) NOT NULL,
        book_title VARCHAR(255) NOT NULL,
        issue_date DATE NOT NULL,
        due_date DATE NOT NULL,
        return_date DATE NULL,
        status ENUM('Active', 'Returned') DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
        FOREIGN KEY (book_id) REFERENCES books(book_id) ON DELETE CASCADE
    )";
    
    $tables = [$books_table, $students_table, $records_table];
    $errors = [];
    
    foreach ($tables as $table_sql) {
        if (!$conn->query($table_sql)) {
            $errors[] = $conn->error;
        }
    }
    
    // Ensure important columns exist (for older schemas)
    // Use information_schema to detect missing columns and add them if needed
    $required_columns = [
        'student_name' => "VARCHAR(255) NOT NULL",
        'book_title' => "VARCHAR(255) NOT NULL",
        'return_date' => "DATE NULL",
        'status' => "ENUM('Active', 'Returned') DEFAULT 'Active'"
    ];

    foreach ($required_columns as $col => $definition) {
        $check_sql = "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = '$database' AND TABLE_NAME = 'issue_records' AND COLUMN_NAME = '$col'";
        $res = $conn->query($check_sql);
        if ($res && $res->num_rows == 0) {
            $alter_sql = "ALTER TABLE issue_records ADD COLUMN $col $definition";
            if (!$conn->query($alter_sql)) {
                // If adding column fails, log and capture error
                error_log('Failed to add column ' . $col . ': ' . $conn->error);
                $errors[] = 'Failed to add column ' . $col . ': ' . $conn->error;
            }
        }
    }
    
    if (empty($errors)) {
        // Insert sample books if table is empty
        $check_books = "SELECT COUNT(*) as count FROM books";
        $result = $conn->query($check_books);
        $row = $result->fetch_assoc();
        
        if ($row['count'] == 0) {
            $sample_books = [
                "('B001', 'Database Management System', 'Dr. Mahesh Sanghavi', '978-0001', 'Technology', 2020, 'Available')",
                "('B002', 'Theory of Computation', 'Dr. Neha Bora', '978-0002', 'Technology', 2012, 'Available')",
                "('B003', 'Computer Networks & Security', 'Mrs. Swati Sinha', '978-0003', 'Technology', 1990, 'Available')",
                "('B004', 'Internet of Things & Embedded System', 'Mr. Parag Achaliya', '978-0004', 'Technology', 2002, 'Available')",
                "('B005', 'System Programming & Operating System', 'Mrs. Madhuri Kawade', '978-0005', 'Technology', 2016, 'Available')"
            ];
            
            $insert_books = "INSERT INTO books (book_id, title, author, isbn, category, publication_year, status) VALUES " . implode(',', $sample_books);
            $conn->query($insert_books);
        }
        
        echo json_encode(['success' => true, 'message' => 'Database setup completed successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Error creating tables: ' . implode(', ', $errors)]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Error creating database: ' . $conn->error]);
}

$conn->close();
?>