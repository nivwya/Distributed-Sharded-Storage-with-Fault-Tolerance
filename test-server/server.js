require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

// ===== CONFIG from .env =====
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

const app = express();
app.use(cors());
app.use(express.json());

// ===== MySQL CONNECTION POOL =====
let pool;

async function initDB() {
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'test_db',
    waitForConnections: true,
    connectionLimit: 10,
  });

  // Auto-create tables
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      user_id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      hashed_password VARCHAR(255) NOT NULL,
      otp VARCHAR(6) DEFAULT NULL,
      otp_timestamp DATETIME DEFAULT NULL,
      verified BOOLEAN DEFAULT FALSE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createFilesTable = `
    CREATE TABLE IF NOT EXISTS files (
      file_id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      filename VARCHAR(255) NOT NULL,
      file_size BIGINT DEFAULT 0,
      last_upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    )
  `;

  try {
    await pool.execute(createUsersTable);
    await pool.execute(createFilesTable);
    console.log(' MySQL connected & tables ready');
  } catch (err) {
    console.error('MySQL initialization failed:', err.message);
    process.exit(1);
  }
}

// ===== HELPERS =====
function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization required' });
  }
  try {
    req.user = jwt.verify(header.split(' ')[1], JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// ============================
//        AUTH ROUTES
// ============================

// POST /api/auth/signup
const nodemailer = require('nodemailer');

// 1. Configure the SMTP Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST, // e.g., smtp.gmail.com or mailtrap.io
  port: process.env.SMTP_PORT || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const [existing] = await pool.execute('SELECT user_id, verified FROM users WHERE email = ?', [email]);
    
    if (existing.length > 0 && existing[0].verified) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const otp = generateOtp();
    const otpTimestamp = new Date();

    if (existing.length > 0) {
      await pool.execute(
        'UPDATE users SET username = ?, hashed_password = ?, otp = ?, otp_timestamp = ? WHERE email = ?',
        [name, hashedPassword, otp, otpTimestamp, email]
      );
    } else {
      await pool.execute(
        'INSERT INTO users (username, email, hashed_password, otp, otp_timestamp) VALUES (?, ?, ?, ?, ?)',
        [name, email, hashedPassword, otp, otpTimestamp]
      );
    }

    // 2. Send the actual email
    const mailOptions = {
      from: `"Your App Name" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Verify Your Account - OTP',
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee">
          <h2>Welcome, ${name}!</h2>
          <p>Your verification code is:</p>
          <h1 style="color: #4A90E2; letter-spacing: 5px;">${otp}</h1>
          <p>This code expires in 10 minutes.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    
    console.log(`✅ Email sent successfully to ${email}`);
    res.json({ message: 'OTP sent to your email', email });

  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Server error during signup' });
  }
});

// POST /api/auth/verify-otp
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const [rows] = await pool.execute(
      'SELECT user_id, username, email, otp, otp_timestamp FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.status(400).json({ message: 'User not found' });
    }

    const user = rows[0];

    if (user.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    // Check expiry (5 minutes)
    const otpAge = Date.now() - new Date(user.otp_timestamp).getTime();
    if (otpAge > 5 * 60 * 1000) {
      await pool.execute('UPDATE users SET otp = NULL, otp_timestamp = NULL WHERE email = ?', [email]);
      return res.status(400).json({ message: 'OTP expired. Please request a new one.' });
    }

    // Mark verified, clear OTP
    await pool.execute(
      'UPDATE users SET verified = TRUE, otp = NULL, otp_timestamp = NULL WHERE email = ?',
      [email]
    );

    const token = jwt.sign(
      { id: user.user_id, email: user.email, name: user.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log(` ${email} verified successfully`);

    res.json({
      message: 'Email verified successfully',
      token,
      user: { id: user.user_id, name: user.username, email: user.email },
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/resend-otp
app.post('/api/auth/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const [rows] = await pool.execute('SELECT user_id FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(400).json({ message: 'User not found' });

    const otp = generateOtp();
    await pool.execute(
      'UPDATE users SET otp = ?, otp_timestamp = ? WHERE email = ?',
      [otp, new Date(), email]
    );

    console.log(`\nResend OTP for ${email}: \x1b[1;33m${otp}\x1b[0m\n`);

    res.json({ message: 'OTP resent successfully' });
  } catch (err) {
    console.error('Resend OTP error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const [rows] = await pool.execute(
      'SELECT user_id, username, email, hashed_password, verified FROM users WHERE email = ?',
      [email]
    );
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.hashed_password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    if (!user.verified) {
      const otp = generateOtp();
      await pool.execute(
        'UPDATE users SET otp = ?, otp_timestamp = ? WHERE email = ?',
        [otp, new Date(), email]
      );
      console.log(`\n📧 Login OTP for ${email}: \x1b[1;33m${otp}\x1b[0m\n`);
      return res.json({ requiresOtp: true, message: 'Email not verified. OTP sent.', email });
    }

    const token = jwt.sign(
      { id: user.user_id, email: user.email, name: user.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log(`${email} logged in`);

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.user_id, name: user.username, email: user.email },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================
//    TOKEN VERIFICATION
// ============================

// POST /api/auth/verify-token
app.post('/api/auth/verify-token', authMiddleware, async (req, res) => {
  try {
    // If authMiddleware passed, token is valid
    res.json({
      valid: true,
      user_id: req.user.id,
      email: req.user.email,
    });
  } catch (err) {
    console.error('Token verification error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ============================
//      FILE TRACKING
// ============================

// GET /api/files — List all files for the authenticated user
app.get('/api/files', authMiddleware, async (req, res) => {
  try {
    const [files] = await pool.execute(
      `SELECT file_id as id, file_id as _id, filename as fileName, filename as name,
              file_size as fileSize, file_size as size,
              last_upload_date as uploadedAt, last_upload_date as createdAt
       FROM files WHERE user_id = ? ORDER BY last_upload_date DESC`,
      [req.user.id]
    );
    res.json(files);
  } catch (err) {
    console.error('Get files error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/files — Record a file entry (called after uploading to orchestrator)
// Frontend uploads file to orchestrator, then calls this to register it
app.post('/api/files', authMiddleware, async (req, res) => {
  try {
    const { filename, file_size } = req.body;
    if (!filename) {
      return res.status(400).json({ message: 'Filename is required' });
    }

    const [result] = await pool.execute(
      'INSERT INTO files (user_id, filename, file_size, last_upload_date) VALUES (?, ?, ?, ?)',
      [req.user.id, filename, file_size || 0, new Date()]
    );

    const fileId = result.insertId;
    console.log(`📁 File "${filename}" registered (id: ${fileId}) by ${req.user.email}`);

    res.json({
      message: 'File entry created successfully',
      file: {
        id: fileId,
        fileName: filename,
        fileSize: file_size || 0,
        uploadedAt: new Date(),
      },
    });
  } catch (err) {
    console.error('Create file entry error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});



// ============================
async function start() {
  await initDB();

  app.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════════╗');
    console.log('║    🚀 Distributed File Sharding — Auth Server   ║');
    console.log('╠══════════════════════════════════════════════════╣');
    console.log(`║  Server:   http://localhost:${PORT}                 ║`);
    console.log(`║  Database: MySQL (${process.env.DB_NAME})              ║`);
    console.log('╠══════════════════════════════════════════════════╣');
    console.log('║  POST /api/auth/signup       Register           ║');
    console.log('║  POST /api/auth/verify-otp   Verify email       ║');
    console.log('║  POST /api/auth/resend-otp   Resend OTP         ║');
    console.log('║  POST /api/auth/login        Login              ║');
    console.log('║  POST /api/auth/verify-token Verify JWT         ║');
    console.log('╠══════════════════════════════════════════════════╣');
    console.log('║  GET  /api/files             List user files    ║');
    console.log('║  POST /api/files             Record file entry  ║');

    console.log('╚══════════════════════════════════════════════════╝');
    console.log('');
    console.log('OTPs will be printed to this console');
    console.log('');
  });
}

start().catch(console.error);