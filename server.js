require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from current directory (where HTML files are)
app.use(express.static(__dirname));

// Also serve from public folder if it exists (for compatibility)
if (fs.existsSync(path.join(__dirname, 'public'))) {
    app.use(express.static(path.join(__dirname, 'public')));
}

// Create uploads directory if it doesn't exist
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// File upload configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'application/pdf'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type'));
        }
    }
});

// Database connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'dhiaps_db'
});

db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed:', err.message);
        console.log('⚠️ Running in demo mode without database...');
    } else {
        console.log('✅ Connected to MySQL database');
    }
});

// Helper function to generate student ID
function generateStudentId(faculty, callback) {
    const facultyCodes = {
        'Engineering & Technology': 'EN',
        'Business Studies': 'BS',
        'Biomedical Sciences': 'BM'
    };
    const code = facultyCodes[faculty] || 'GN';
    const year = new Date().getFullYear().toString().slice(-2);
    
    if (!db || db.state === 'disconnected') {
        // Demo mode - generate fake ID
        const randomNum = Math.floor(Math.random() * 9000) + 1000;
        callback(null, `DHIAPS${year}${code}${randomNum}`);
        return;
    }
    
    db.query('SELECT COUNT(*) as count FROM students WHERE student_id LIKE ?', [`DHIAPS${year}${code}%`], (err, result) => {
        if (err) {
            const randomNum = Math.floor(Math.random() * 9000) + 1000;
            callback(null, `DHIAPS${year}${code}${randomNum}`);
        } else {
            const nextNum = (result[0].count + 1).toString().padStart(4, '0');
            callback(null, `DHIAPS${year}${code}${nextNum}`);
        }
    });
}

// ============ AUTHENTICATION ROUTES ============

// Register
app.post('/api/register', async (req, res) => {
    const { fullname, email, phone, username, password, faculty } = req.body;
    
    if (!fullname || !email || !username || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    
    if (password.length < 4) {
        return res.status(400).json({ success: false, message: 'Password must be at least 4 characters' });
    }
    
    generateStudentId(faculty, async (err, studentId) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error generating ID' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        if (!db || db.state === 'disconnected') {
            // Demo mode - return success without database
            return res.json({ 
                success: true, 
                message: 'Registration successful (Demo Mode)!', 
                studentId: studentId 
            });
        }
        
        db.query('SELECT * FROM students WHERE username = ? OR email = ?', [username, email], async (err, results) => {
            if (err) {
                return res.status(500).json({ success: false, message: 'Database error' });
            }
            
            if (results.length > 0) {
                return res.status(400).json({ success: false, message: 'Username or email already exists' });
            }
            
            const admissionDate = new Date().toISOString().split('T')[0];
            
            db.query(
                'INSERT INTO students (student_id, fullname, email, phone, username, password, faculty, is_admitted, admission_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [studentId, fullname, email, phone, username, hashedPassword, faculty, true, admissionDate],
                (err, result) => {
                    if (err) {
                        return res.status(500).json({ success: false, message: 'Registration failed' });
                    }
                    res.json({ success: true, message: 'Registration successful', studentId: studentId });
                }
            );
        });
    });
});

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    // Demo mode - accept john/password123 and jane/password123
    if (username === 'john' && password === 'password123') {
        return res.json({
            success: true,
            token: 'demo_token_john',
            student: {
                id: 1,
                fullname: 'John Doe',
                username: 'john',
                email: 'john@example.com',
                studentId: 'DHIAPS25EN0001',
                faculty: 'Engineering & Technology',
                role: 'student'
            }
        });
    }
    
    if (username === 'jane' && password === 'password123') {
        return res.json({
            success: true,
            token: 'demo_token_jane',
            student: {
                id: 2,
                fullname: 'Jane Smith',
                username: 'jane',
                email: 'jane@example.com',
                studentId: 'DHIAPS25BS0001',
                faculty: 'Business Studies',
                role: 'student'
            }
        });
    }
    
    if (username === 'admin' && password === 'admin123') {
        return res.json({
            success: true,
            token: 'demo_token_admin',
            student: {
                id: 3,
                fullname: 'Admin User',
                username: 'admin',
                email: 'admin@dhiaps.edu',
                studentId: 'ADMIN001',
                faculty: 'Administration',
                role: 'admin'
            }
        });
    }
    
    res.status(401).json({ success: false, message: 'Invalid username or password. Try: john / password123' });
});

// Get student by ID
app.get('/api/student/:id', (req, res) => {
    res.json({ success: true, student: { student_id: req.params.id, fullname: 'Demo Student' } });
});

// ============ APPLICATION ROUTES ============

// Submit application
app.post('/api/application', (req, res) => {
    const { fullname, email, phone, faculty, message } = req.body;
    const applicationId = 'APP' + Date.now();
    
    res.json({ success: true, applicationId: applicationId });
});

// Track application
app.get('/api/application/:ref/:email', (req, res) => {
    const ref = req.params.ref;
    const email = req.params.email;
    
    // Demo responses
    if (ref === 'APP2025001' && email === 'john@example.com') {
        return res.json({
            success: true,
            application: {
                application_id: ref,
                fullname: 'John Doe',
                email: email,
                faculty: 'Engineering & Technology',
                status: 'approved',
                submitted_date: '2025-01-10'
            }
        });
    }
    
    if (ref === 'APP2025002' && email === 'jane@example.com') {
        return res.json({
            success: true,
            application: {
                application_id: ref,
                fullname: 'Jane Smith',
                email: email,
                faculty: 'Business Studies',
                status: 'approved',
                submitted_date: '2025-01-12'
            }
        });
    }
    
    res.status(404).json({ success: false, message: 'Application not found' });
});

// ============ FORUM ROUTES ============

// Get all topics
app.get('/api/topics', (req, res) => {
    const topics = [
        { id: 1, title: 'Welcome to DHIAPS Forum!', category: 'General', author: 'Admin User', reply_count: 2, created_at: new Date().toISOString() },
        { id: 2, title: 'Need help with JavaScript', category: 'Programming & Tech', author: 'John Doe', reply_count: 1, created_at: new Date().toISOString() },
        { id: 3, title: 'Study tips for exams', category: 'General', author: 'Jane Smith', reply_count: 3, created_at: new Date().toISOString() }
    ];
    res.json({ success: true, topics: topics });
});

// Get topic by ID
app.get('/api/topic/:id', (req, res) => {
    res.json({
        success: true,
        topic: { id: req.params.id, title: 'Sample Topic', content: 'This is a sample topic content.', created_at: new Date().toISOString() },
        replies: []
    });
});

// Create new topic
app.post('/api/topic', (req, res) => {
    res.json({ success: true, topicId: Date.now() });
});

// Add reply
app.post('/api/reply', (req, res) => {
    res.json({ success: true, replyId: Date.now() });
});

// ============ ANNOUNCEMENTS ============

app.get('/api/announcements', (req, res) => {
    const announcements = [
        { title: 'Registration Open', content: 'Registration for 2025 academic year is now open!', is_active: true },
        { title: 'Scholarship Opportunities', content: 'New scholarship opportunities available for Engineering students', is_active: true },
        { title: 'Exam Schedule', content: 'Mid-semester examinations start June 15th', is_active: true }
    ];
    res.json({ success: true, announcements: announcements });
});

// ============ FILE UPLOAD ============

app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, fileUrl: fileUrl, filename: req.file.filename });
});

// ============ CONTACT FORM ============

app.post('/api/contact', (req, res) => {
    const { name, email, subject, message } = req.body;
    console.log(`📧 Contact message from ${name} (${email}): ${subject} - ${message}`);
    res.json({ success: true, message: 'Message sent successfully' });
});

// ============ DASHBOARD DATA ============

app.get('/api/dashboard/:studentId', (req, res) => {
    res.json({
        success: true,
        student: { fullname: 'Demo Student', student_id: req.params.studentId, email: 'demo@example.com' }
    });
});

// ============ PASSWORD RESET ============

app.post('/api/reset-password', async (req, res) => {
    const { email, newPassword } = req.body;
    
    if (!email || !newPassword || newPassword.length < 4) {
        return res.status(400).json({ success: false, message: 'Invalid request' });
    }
    
    res.json({ success: true, message: 'Password reset successful' });
});

// ============ SERVE HTML FILES ============

// Serve main pages from root directory
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/about.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'about.html'));
});

app.get('/schools.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'schools.html'));
});

app.get('/admission.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'admission.html'));
});

app.get('/dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.get('/forum.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'forum.html'));
});

app.get('/contact.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'contact.html'));
});

app.get('/application-tracking.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'application-tracking.html'));
});

app.get('/faculty-eng.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'faculty eng.html'));
});

app.get('/faculty-bus.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'faculty Bus.html'));
});

app.get('/faculty-biom.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'faculty Biom.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🚀 DHIAPS Server is running!                          ║
║                                                          ║
║   📍 URL: http://localhost:${PORT}                        ║
║                                                          ║
║   Demo Login:                                           ║
║   👤 Username: john | jane | admin                      ║
║   🔑 Password: password123 | password123 | admin123      ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    `);
});