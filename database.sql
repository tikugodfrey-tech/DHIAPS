-- Create Database
CREATE DATABASE IF NOT EXISTS dhiaps_db;
USE dhiaps_db;

-- Students Table
CREATE TABLE IF NOT EXISTS students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id VARCHAR(20) UNIQUE NOT NULL,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20),
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    faculty VARCHAR(100),
    role ENUM('student', 'admin', 'faculty') DEFAULT 'student',
    is_admitted BOOLEAN DEFAULT TRUE,
    admission_date DATE,
    registration_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_username (username)
);

-- Applications Table
CREATE TABLE IF NOT EXISTS applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id VARCHAR(20) UNIQUE NOT NULL,
    fullname VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    faculty VARCHAR(100),
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    message TEXT,
    student_id VARCHAR(20),
    submitted_date DATE,
    decision_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE SET NULL
);

-- Forum Topics Table
CREATE TABLE IF NOT EXISTS forum_topics (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(50) NOT NULL,
    author VARCHAR(100) NOT NULL,
    author_username VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    reply_count INT DEFAULT 0,
    view_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_created (created_at)
);

-- Forum Replies Table
CREATE TABLE IF NOT EXISTS forum_replies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    topic_id INT NOT NULL,
    author VARCHAR(100) NOT NULL,
    author_username VARCHAR(50) NOT NULL,
    content TEXT NOT NULL,
    attachments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (topic_id) REFERENCES forum_topics(id) ON DELETE CASCADE,
    INDEX idx_topic (topic_id)
);

-- News & Announcements Table
CREATE TABLE IF NOT EXISTS announcements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert Sample Data
INSERT INTO students (student_id, fullname, email, phone, username, password, faculty, role, is_admitted, admission_date) VALUES
('DHIAPS25EN0001', 'John Doe', 'john@example.com', '1234567890', 'john', '$2a$10$5YKpQHqZqZqZqZqZqZqZqO', 'Engineering & Technology', 'student', TRUE, CURDATE()),
('DHIAPS25BS0001', 'Jane Smith', 'jane@example.com', '0987654321', 'jane', '$2a$10$5YKpQHqZqZqZqZqZqZqZqO', 'Business Studies', 'student', TRUE, CURDATE()),
('ADMIN001', 'Admin User', 'admin@dhiaps.edu', '1234567890', 'admin', '$2a$10$5YKpQHqZqZqZqZqZqZqZqO', 'Administration', 'admin', TRUE, CURDATE());

-- Insert Sample Forum Topics
INSERT INTO forum_topics (title, category, author, author_username, content, reply_count) VALUES
('Welcome to DHIAPS Forum! 🎉', 'General', 'Admin User', 'admin', 'Welcome everyone! This is our official student forum. Feel free to introduce yourself and ask questions.', 0);

-- Insert Sample Announcements
INSERT INTO announcements (title, content, is_active) VALUES
('Registration Open', 'Registration for 2025 academic year is now open!', TRUE),
('Scholarship Opportunities', 'New scholarship opportunities available for Engineering students', TRUE),
('Exam Schedule', 'Mid-semester examinations start June 15th', TRUE);

-- Note: Default password for all demo accounts is 'password123'
-- In production, use proper password hashing