<?php
// API-friendly error handling: convert PHP errors/exceptions/fatal errors to JSON responses
// This file is included by API endpoints; installing these handlers prevents HTML error pages
// from being sent to clients that expect JSON (which causes "Unexpected token '<'" errors).
if (php_sapi_name() !== 'cli') {
    ini_set('display_errors', '0');
    ini_set('display_startup_errors', '0');
    ini_set('log_errors', '1');
    error_reporting(E_ALL);

    // Helper to send a JSON error response
    function _send_json_error_response($code = 500, $message = 'Internal Server Error', $details = null) {
        if (!headers_sent()) {
            header('Content-Type: application/json');
            http_response_code($code);
        }
        $payload = ['success' => false, 'message' => $message];
        if ($details !== null) $payload['details'] = $details;
        echo json_encode($payload);
    }

    // Convert PHP errors to ErrorException so they can be handled by the exception handler
    set_error_handler(function ($severity, $message, $file, $line) {
        // Respect error_reporting level
        if (!(error_reporting() & $severity)) {
            return false;
        }
        throw new ErrorException($message, 0, $severity, $file, $line);
    });

    // Uncaught exceptions -> JSON
    set_exception_handler(function ($ex) {
        error_log("Uncaught exception: " . $ex->getMessage() . " in " . $ex->getFile() . ":" . $ex->getLine());
        _send_json_error_response(500, 'Internal Server Error', $ex->getMessage());
        exit;
    });

    // Shutdown handler to catch fatal errors
    register_shutdown_function(function () {
        $err = error_get_last();
        if ($err !== null && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR])) {
            error_log('Shutdown fatal error: ' . print_r($err, true));
            if (!headers_sent()) {
                header('Content-Type: application/json');
                http_response_code(500);
            }
            $payload = ['success' => false, 'message' => 'Fatal error', 'details' => $err];
            echo json_encode($payload);
        }
    });
}

class Database {
    private $host = 'localhost';
    private $username = 'root';
    // Use empty password by default (XAMPP). If your MySQL root has a password, update this value.
    private $password = '';
    private $database = 'library_management';
    public $conn;
    
    public function __construct() {
        // Create mysqli connection
        $this->conn = new mysqli($this->host, $this->username, $this->password, $this->database);

        if ($this->conn->connect_error) {
            // Fail fast with a clear message. In production, consider logging instead of die().
            die("Connection failed: " . $this->conn->connect_error);
        }

        // Ensure UTF-8 charset
        if (! $this->conn->set_charset('utf8mb4')) {
            // Non-fatal, but helpful to know
            error_log('Warning: could not set charset utf8mb4: ' . $this->conn->error);
        }
    }
    
    public function getConnection() {
        return $this->conn;
    }
}
?>