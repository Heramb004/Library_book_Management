// ==========================
// Library Management System - script.js
// ==========================

// Global variables
let currentTheme = "light";
let books = [];
let issuedRecords = [];
let students = [];
let currentPage = "home";

// PHP endpoints
// Use a relative base so the app works whether served from localhost or a subpath.
const PHP_BASE = window.location.origin + window.location.pathname.replace(/index\.html$|\/$/, '') + '/';
const PHP_ENDPOINTS = {
    books: 'books.php',
    records: 'records.php',
    students: 'students.php',
    stats: 'stats.php',
    setup: 'setup_database.php',
    add_book: 'add_book.php',
    issue_book: 'issue_book.php',
    return_book: 'return_book.php',
    add_student: 'add_student.php',
    delete_student: 'delete_student.php'
};

// ==========================
// Initialization
// ==========================
document.addEventListener("DOMContentLoaded", () => {
    initializeTheme();
    setupDatabase().then(() => {
        loadAllData();
    });

    // Set default due date to 14 days from today
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);
    const issueDueDate = document.getElementById("issueDueDate");
    if (issueDueDate) {
        issueDueDate.value = dueDate.toISOString().split("T")[0];
        issueDueDate.min = new Date().toISOString().split("T")[0];
    }

    // Show modals initially hidden
    document.getElementById('addBookModal').classList.remove('show');
    document.getElementById('addStudentModal').classList.remove('show');
});

// ==========================
// Database Setup
// ==========================
async function setupDatabase() {
    try {
        const response = await fetch(PHP_BASE + PHP_ENDPOINTS.setup);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.success) {
            console.log('Database setup completed');
        } else {
            console.error('Database setup failed:', result.message);
            showNotification('Database setup failed: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error setting up database:', error);
        showNotification('Error setting up database. Please check PHP server.', 'error');
    }
}

// ==========================
// Error handling for PHP requests
// ==========================
async function handlePHPRequest(url, data = null) {
    try {
        const options = {
            method: data ? 'POST' : 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        };

        if (data) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(url, options);

        if (!response.ok) {
            // Try to read response body (text) for better error messages
            let text = await response.text().catch(() => null);
            if (text) {
                // If the response looks like JSON, try to parse it
                try {
                    const parsed = JSON.parse(text);
                    throw new Error(parsed.message || `HTTP error! status: ${response.status}`);
                } catch (e) {
                    // Not JSON — return a helpful message (strip HTML tags lightly)
                    const plain = text.replace(/<[^>]+>/g, '').trim();
                    throw new Error(plain || `HTTP error! status: ${response.status}`);
                }
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Read text first to avoid JSON parse errors on HTML responses
        const contentType = response.headers.get('content-type') || '';
        const text = await response.text();

        // If server returned HTML (typical PHP error), surface first lines as message
        if (contentType.indexOf('application/json') === -1) {
            // Try parse JSON from text if possible
            try {
                return JSON.parse(text);
            } catch (e) {
                const plain = text.replace(/<[^>]+>/g, '').trim();
                throw new Error(plain || 'Server returned non-JSON response');
            }
        }

        // Otherwise parse JSON normally
        return JSON.parse(text);
    } catch (error) {
        console.error('PHP Request Error:', error);

        if (error.message.includes('Failed to fetch')) {
            showNotification('Cannot connect to server. Please check if PHP server is running.', 'error');
        } else {
            showNotification('Server error: ' + error.message, 'error');
        }
        throw error;
    }
}

// ==========================
// Data Management - PHP Connection
// ==========================
async function loadAllData() {
    try {
        await Promise.all([
            loadBooks(),
            loadRecords(),
            loadStudents(),
            loadStats()
        ]);
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Error loading data from server', 'error');
    }
}

async function loadBooks() {
    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.books);

        if (data.success) {
            books = data.books;
            renderBooks();
            updateStats();
        } else {
            throw new Error(data.message || 'Failed to load books');
        }
    } catch (error) {
        console.error('Error loading books:', error);
    }
}

async function loadRecords() {
    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.records);

        if (data.success) {
            issuedRecords = data.records;
            renderRecords();
            updateRecordsStats();
            updateStats();
        } else {
            throw new Error(data.message || 'Failed to load records');
        }
    } catch (error) {
        console.error('Error loading records:', error);
    }
}

async function loadStudents() {
    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.students);

        if (data.success) {
            students = data.students;
            updateStats();
        } else {
            throw new Error(data.message || 'Failed to load students');
        }
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

async function loadStats() {
    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.stats);

        if (data.success) {
            updateDashboardStats(data.stats);
        } else {
            throw new Error(data.message || 'Failed to load stats');
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function updateStats() {
    const totalBooks = books.length;
    const availableBooks = books.filter(book => book.status === 'Available').length;
    const issuedBooks = books.filter(book => book.status === 'Issued').length;
    const activeStudents = students.length;

    // Update home page stats
    document.getElementById('totalBooks').textContent = totalBooks;
    document.getElementById('availableBooks').textContent = availableBooks;
    document.getElementById('issuedBooks').textContent = issuedBooks;
    document.getElementById('totalStudents').textContent = activeStudents;

    // Update quick reference
    document.getElementById('quickAvailableBooks').textContent = `${availableBooks} books available`;
    document.getElementById('quickIssuedBooks').textContent = `${issuedBooks} books issued`;

    const overdueCount = issuedRecords.filter(record =>
        record.status === 'Active' && new Date(record.due_date) < new Date()
    ).length;
    document.getElementById('quickOverdueBooks').textContent = `${overdueCount} books overdue`;
}

function updateDashboardStats(stats) {
    document.getElementById('adminTotalBooks').textContent = stats.total_books || 0;
    document.getElementById('adminTotalStudents').textContent = stats.total_students || 0;
    document.getElementById('utilizationRate').textContent = (stats.utilization_rate || 0) + '%';
    document.getElementById('overdueBooks').textContent = stats.overdue_books || 0;
}

// ==========================
// Theme Management
// ==========================
function initializeTheme() {
    const savedTheme = localStorage.getItem("theme") || "system";
    setTheme(savedTheme);
}

function setTheme(theme) {
    currentTheme = theme;
    localStorage.setItem("theme", theme);

    if (theme === "system") {
        const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light";
        document.documentElement.setAttribute("data-theme", systemTheme);
    } else {
        document.documentElement.setAttribute("data-theme", theme);
    }

    closeThemeDropdown();
}

function toggleThemeDropdown() {
    const menu = document.getElementById("themeMenu");
    menu.classList.toggle("show");
}

function closeThemeDropdown() {
    const menu = document.getElementById("themeMenu");
    menu.classList.remove("show");
}

// ==========================
// Navigation
// ==========================
function showPage(pageId) {
    document.querySelectorAll(".page").forEach((page) => {
        page.classList.remove("active");
    });
    document.getElementById(pageId + "-page").classList.add("active");

    document.querySelectorAll(".nav-item, .mobile-nav-item").forEach((item) => {
        item.classList.remove("active");
    });
    document
        .querySelectorAll(`[data-page="${pageId}"]`)
        .forEach((item) => item.classList.add("active"));

    currentPage = pageId;

    // Refresh data when switching to certain pages
    if (pageId === 'books') {
        loadBooks();
    } else if (pageId === 'records') {
        loadRecords();
    } else if (pageId === 'admin') {
        loadStats();
        // Hide students section by default
        const studentsSection = document.getElementById('studentsSection');
        if (studentsSection) {
            studentsSection.style.display = 'none';
        }
    }
}

function toggleMobileMenu() {
    const mobileNav = document.getElementById("mobileNav");
    const menuIcon = document.querySelector(".menu-icon");
    const closeIcon = document.querySelector(".close-icon");

    mobileNav.classList.toggle("show");
    if (mobileNav.classList.contains("show")) {
        menuIcon.style.transform = "rotate(90deg) scale(0)";
        closeIcon.style.transform = "rotate(0deg) scale(1)";
    } else {
        menuIcon.style.transform = "rotate(0deg) scale(1)";
        closeIcon.style.transform = "rotate(-90deg) scale(0)";
    }
}

function closeMobileMenu() {
    const mobileNav = document.getElementById("mobileNav");
    const menuIcon = document.querySelector(".menu-icon");
    const closeIcon = document.querySelector(".close-icon");

    mobileNav.classList.remove("show");
    menuIcon.style.transform = "rotate(0deg) scale(1)";
    closeIcon.style.transform = "rotate(-90deg) scale(0)";
}

// ==========================
// Books Functionality
// ==========================
function renderBooks() {
    const booksGrid = document.getElementById("booksGrid");
    if (!booksGrid) return;

    const filteredBooks = getFilteredBooks();

    if (filteredBooks.length === 0) {
        booksGrid.innerHTML = `
            <div class="empty-state">
                <span class="material-icons">book</span>
                <h3>No Books Found</h3>
                <p>No books match your search criteria. Try adjusting your filters or add new books.</p>
            </div>
        `;
    } else {
        booksGrid.innerHTML = filteredBooks
            .map(
                (book, index) => `
                    <div class="book-card" style="animation-delay: ${index * 100}ms">
                        <h3 class="book-title">${book.title}</h3>
                        <p class="book-author">by ${book.author}</p>
                        <div class="book-details">
                            <span><strong>ID:</strong> ${book.book_id}</span>
                            <span><strong>ISBN:</strong> ${book.isbn}</span>
                            <span><strong>Category:</strong> ${book.category}</span>
                            <span><strong>Year:</strong> ${book.publication_year}</span>
                        </div>
                        <div class="book-status status-${book.status.toLowerCase()}">
                            <span class="material-icons">${getStatusIcon(book.status)}</span>
                            <span>${book.status}</span>
                        </div>
                    </div>
                `
            )
            .join("");
    }
}

function getFilteredBooks() {
    const searchTerm =
        document.getElementById("bookSearch")?.value.toLowerCase() || "";
    const statusFilter = document.getElementById("statusFilter")?.value || "";
    const categoryFilter = document.getElementById("categoryFilter")?.value || "";

    return books.filter((book) => {
        const matchesSearch =
            book.title.toLowerCase().includes(searchTerm) ||
            book.author.toLowerCase().includes(searchTerm) ||
            book.isbn.toLowerCase().includes(searchTerm) ||
            book.book_id.toLowerCase().includes(searchTerm);
        const matchesStatus = !statusFilter || book.status === statusFilter;
        const matchesCategory = !categoryFilter || book.category === categoryFilter;

        return matchesSearch && matchesStatus && matchesCategory;
    });
}

function filterBooks() {
    renderBooks();
}

function sortBooks() {
    const sortBy = document.getElementById("sortBy")?.value || "title";

    books.sort((a, b) => {
        if (sortBy === "year") return b.publication_year - a.publication_year;
        return a[sortBy === "year" ? "publication_year" : sortBy].localeCompare(b[sortBy === "year" ? "publication_year" : sortBy]);
    });

    renderBooks();
}

function getStatusIcon(status) {
    switch (status) {
        case "Available":
            return "check_circle";
        case "Issued":
            return "person";
        case "Reserved":
            return "schedule";
        default:
            return "circle";
    }
}

// ==========================
// Book Management Functions - PHP Connection
// ==========================
async function addBook(event) {
    event.preventDefault();
    console.log('Add Book function called'); // Debugging

    const bookData = {
        title: document.getElementById("bookTitle").value,
        author: document.getElementById("bookAuthor").value,
        isbn: document.getElementById("bookIsbn").value,
        category: document.getElementById("bookCategory").value,
        year: parseInt(document.getElementById("bookYear").value)
    };

    // Validation
    if (!bookData.title || !bookData.author || !bookData.isbn) {
        showNotification("Please fill in all required fields.", "error");
        return;
    }

    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.add_book, bookData);

        if (data.success) {
            showNotification("Book added successfully!", "success");
            closeAddBookModal();
            await loadBooks(); // Reload books from server
        } else {
            showNotification(data.message || "Error adding book", "error");
        }
    } catch (error) {
        console.error('Error adding book:', error);
        showNotification('Error adding book to database', 'error');
    }
}

async function issueBook(event) {
    event.preventDefault();

    const issueData = {
        student_id: document.getElementById("issueStudentId").value,
        student_name: document.getElementById("issueStudentName").value,
        book_id: document.getElementById("issueBookId").value,
        due_date: document.getElementById("issueDueDate").value
    };

    // Validate required fields
    if (!issueData.student_id || !issueData.student_name || !issueData.book_id || !issueData.due_date) {
        showNotification("Please fill in all required fields.", "error");
        return;
    }

    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.issue_book, issueData);

        if (data.success) {
            showNotification(`Book issued to ${issueData.student_name} successfully!`, "success");
            document.getElementById("issueForm").reset();

            // Reset due date to 14 days from today
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + 14);
            document.getElementById("issueDueDate").value = dueDate.toISOString().split("T")[0];

            await Promise.all([loadBooks(), loadRecords()]); // Reload data
        } else {
            showNotification(data.message || "Error issuing book", "error");
        }
    } catch (error) {
        console.error('Error issuing book:', error);
    }
}

async function returnBook(event) {
    event.preventDefault();

    const returnData = {
        student_id: document.getElementById("returnStudentId").value,
        book_id: document.getElementById("returnBookId").value
    };

    // Validate required fields
    if (!returnData.student_id || !returnData.book_id) {
        showNotification("Please fill in all required fields.", "error");
        return;
    }

    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.return_book, returnData);

        if (data.success) {
            showNotification("Book returned successfully!", "success");
            document.getElementById("returnForm").reset();
            await Promise.all([loadBooks(), loadRecords()]); // Reload data
        } else {
            showNotification(data.message || "Error returning book", "error");
        }
    } catch (error) {
        console.error('Error returning book:', error);
    }
}

// ==========================
// Records Functionality
// ==========================
function renderRecords() {
    const tableBody = document.getElementById("recordsTableBody");
    if (!tableBody) return;

    const filteredRecords = getFilteredRecords();

    if (filteredRecords.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">
                    <div class="empty-state">
                        <span class="material-icons">list</span>
                        <h3>No Records Found</h3>
                        <p>No issue records found. Start by issuing some books to students.</p>
                    </div>
                </td>
            </tr>
        `;
    } else {
        tableBody.innerHTML = filteredRecords
            .map(
                (record, index) => `
                    <tr style="animation-delay: ${index * 50}ms">
                        <td>${record.student_id}</td>
                        <td>${record.student_name}</td>
                        <td>${record.book_title} (${record.book_id})</td>
                        <td>${formatDate(record.issue_date)}</td>
                        <td>${formatDate(record.due_date)}</td>
                        <td>
                            <div class="book-status status-${getRecordStatusClass(record)}">
                                <span class="material-icons">${getRecordStatusIcon(record)}</span>
                                <span>${getRecordStatus(record)}</span>
                            </div>
                        </td>
                        <td>
                            ${record.status === "Active" ? `
                            <button class="btn btn-outline" onclick="returnBookFromRecord('${record.student_id}', '${record.book_id}')">
                                <span class="material-icons">check</span>
                                <span>Return</span>
                            </button>
                            ` : `
                            <span class="returned-text">Returned</span>
                            `}
                        </td>
                    </tr>
                `
            )
            .join("");
    }
}

function getFilteredRecords() {
    return issuedRecords;
}

function getRecordStatus(record) {
    if (record.status === "Returned") {
        return "Returned";
    }

    const today = new Date();
    const dueDate = new Date(record.due_date);
    const daysDiff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

    if (daysDiff < 0) return "Overdue";
    if (daysDiff <= 3) return "Due Soon";
    return "Active";
}

function getRecordStatusClass(record) {
    const status = getRecordStatus(record);
    switch (status) {
        case "Active":
            return "available";
        case "Overdue":
            return "issued";
        case "Due Soon":
            return "reserved";
        case "Returned":
            return "available";
        default:
            return "available";
    }
}

function getRecordStatusIcon(record) {
    const status = getRecordStatus(record);
    switch (status) {
        case "Active":
            return "check_circle";
        case "Overdue":
            return "warning";
        case "Due Soon":
            return "schedule";
        case "Returned":
            return "check_circle";
        default:
            return "circle";
    }
}

function sortRecords(sortBy) {
    issuedRecords.sort((a, b) => {
        return a[sortBy].localeCompare(b[sortBy]);
    });
    renderRecords();
}

function updateRecordsStats() {
    const activeRecords = issuedRecords.filter(record => record.status === 'Active');
    const totalIssued = activeRecords.length;
    const overdue = activeRecords.filter((r) => getRecordStatus(r) === 'Overdue').length;
    const dueSoon = activeRecords.filter((r) => getRecordStatus(r) === 'Due Soon').length;

    document.getElementById('totalIssued').textContent = totalIssued;
    document.getElementById('overdueCount').textContent = overdue;
    document.getElementById('dueSoonCount').textContent = dueSoon;
}

function returnBookFromRecord(studentId, bookId) {
    // Pre-fill the return form
    document.getElementById("returnStudentId").value = studentId;
    document.getElementById("returnBookId").value = bookId;

    // Navigate to issue/return page
    showPage("issue");

    // Scroll to return form
    setTimeout(() => {
        document.getElementById("returnForm").scrollIntoView({
            behavior: "smooth",
        });
    }, 300);
}

// ==========================
// Student Management - PHP Connection
// ==========================
function renderStudents() {
    const tableBody = document.getElementById('studentsTableBody');
    if (!tableBody) return;

    if (!students || students.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">
                    <div class="empty-state">
                        <span class="material-icons">person</span>
                        <h3>No Students Found</h3>
                        <p>No students have been added yet. Click "Add Student" to get started.</p>
                    </div>
                </td>
            </tr>
        `;
    } else {
        tableBody.innerHTML = students.map(student => `
            <tr>
                <td>${student.student_id}</td>
                <td>${student.name}</td>
                <td>${student.email}</td>
                <td>${student.phone || 'N/A'}</td>
                <td>${student.department || 'N/A'}</td>
                <td>${student.active_books || 0}</td>
                <td>
                    <button class="btn btn-outline" onclick="issueBookToStudent('${student.student_id}', '${student.name}')">
                        <span class="material-icons">book</span>
                        <span>Issue Book</span>
                    </button>
                    <button class="btn btn-outline" onclick="deleteStudent('${student.student_id}')">
                        <span class="material-icons">delete</span>
                        <span>Delete</span>
                    </button>
                </td>
            </tr>
        `).join('');
    }
}

function showStudentList() {
    const studentsSection = document.getElementById('studentsSection');
    studentsSection.style.display = 'block';
    loadStudents();
    renderStudents();
}

async function addStudent(event) {
    event.preventDefault();
    console.log('Add Student function called'); // Debugging

    const studentData = {
        name: document.getElementById('studentName').value,
        email: document.getElementById('studentEmail').value,
        phone: document.getElementById('studentPhone').value,
        department: document.getElementById('studentDepartment').value
    };

    // Validate required fields
    if (!studentData.name || !studentData.email) {
        showNotification("Please fill in all required fields.", "error");
        return;
    }

    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.add_student, studentData);

        if (data.success) {
            showNotification(`Student added successfully! Student ID: ${data.student_id}`, 'success');
            closeAddStudentModal();
            await loadStudents(); // Reload students list
            if (document.getElementById('studentsSection').style.display !== 'none') {
                renderStudents();
            }
        } else {
            showNotification(data.message || 'Error adding student', 'error');
        }
    } catch (error) {
        console.error('Error adding student:', error);
        showNotification('Error adding student to database', 'error');
    }
}

async function deleteStudent(studentId) {
    if (!confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
        return;
    }

    try {
        const data = await handlePHPRequest(PHP_BASE + PHP_ENDPOINTS.delete_student, { student_id: studentId });

        if (data.success) {
            showNotification('Student deleted successfully!', 'success');
            await loadStudents(); // Reload students list
            renderStudents();
        } else {
            showNotification(data.message || 'Error deleting student', 'error');
        }
    } catch (error) {
        console.error('Error deleting student:', error);
    }
}

function issueBookToStudent(studentId, studentName) {
    // Pre-fill the issue form and navigate to issue page
    document.getElementById('issueStudentId').value = studentId;
    document.getElementById('issueStudentName').value = studentName;

    // Navigate to issue page
    showPage('issue');

    // Scroll to issue form
    setTimeout(() => {
        document.getElementById("issueForm").scrollIntoView({
            behavior: 'smooth',
        });
    }, 300);
}

// ==========================
// Modal Management
// ==========================
// ==========================
// Modal Management
// ==========================
function openAddBookModal() {
    console.log('Opening Add Book Modal'); // Debug line
    const modal = document.getElementById("addBookModal");
    if (modal) {
        modal.style.display = "flex";
    } else {
        console.error('Add Book Modal not found');
    }
}

function closeAddBookModal() {
    const modal = document.getElementById("addBookModal");
    if (modal) {
        modal.style.display = "none";
        document.getElementById("addBookForm").reset();
    }
}

function openAddStudentModal() {
    console.log('Opening Add Student Modal'); // Debug line
    const modal = document.getElementById("addStudentModal");
    if (modal) {
        modal.style.display = "flex";
    } else {
        console.error('Add Student Modal not found');
    }
}

function closeAddStudentModal() {
    const modal = document.getElementById("addStudentModal");
    if (modal) {
        modal.style.display = "none";
        document.getElementById("addStudentForm").reset();
    }
}

// Close modals when clicking outside
document.addEventListener("click", (event) => {
    if (event.target.classList.contains("modal")) {
        closeAddBookModal();
        closeAddStudentModal();
    }
});

// ==========================
// Utility Functions
// ==========================
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function showNotification(message, type = "success") {
    const notification = document.getElementById("notification");
    const messageEl = notification.querySelector(".notification-message");
    const iconEl = notification.querySelector(".notification-icon");

    messageEl.textContent = message;

    if (type === "error") {
        iconEl.textContent = "error";
        iconEl.style.color = "#ef4444";
    } else {
        iconEl.textContent = "check_circle";
        iconEl.style.color = "#10b981";
    }

    notification.classList.add("show");
    setTimeout(() => notification.classList.remove("show"), 3000);
}

// ==========================
// Event Listeners
// ==========================
document.addEventListener("click", (event) => {
    if (!event.target.closest(".theme-dropdown")) closeThemeDropdown();
    if (
        !event.target.closest(".modal-content") &&
        event.target.classList.contains("modal")
    ) {
        closeAddBookModal();
        closeAddStudentModal();
    }
});

window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
        if (currentTheme === "system") setTheme("system");
    });