const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here';

// POST: User Login
// POST: User Login (Plain text password version)
router.post('/login', async (req, res) => {
    try {
        const { mailid, password } = req.body;

        console.log('Login attempt for:', mailid);

        // Validation
        if (!mailid || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Query user by email
        const query = 'SELECT user_id, role, name, mailid, password FROM users WHERE mailid = ?';
        
        const [results] = await db.query(query, [mailid]);

        console.log('Query results:', results.length);

        if (results.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = results[0];

        // Compare password directly (plain text comparison)
        const isPasswordValid = (password === user.password);
        
        console.log('Password valid:', isPasswordValid);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user.user_id, 
                email: user.mailid, 
                role: user.role,
                name: user.name
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Send success response (excluding password)
        const userWithoutPassword = {
            user_id: user.user_id,
            role: user.role,
            name: user.name,
            mailid: user.mailid
        };
        
        res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error: ' + error.message
        });
    }
});

// GET: Get all users
router.get('/', async (req, res) => {
    try {
        const query = 'SELECT user_id, role, name, mailid, created_at FROM users';
        const [results] = await db.query(query);
        
        res.status(200).json({
            success: true,
            users: results
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching users'
        });
    }
});

// POST: Create new user (registration)
router.post('/register', async (req, res) => {
    try {
        const { role, name, mailid, password } = req.body;

        // Validation
        if (!role || !name || !mailid || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if user exists
        const checkQuery = 'SELECT user_id FROM users WHERE mailid = ?';
        const [existingUsers] = await db.query(checkQuery, [mailid]);

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Email already exists'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert new user
        const insertQuery = 'INSERT INTO users (role, name, mailid, password) VALUES (?, ?, ?, ?)';
        const [result] = await db.query(insertQuery, [role, name, mailid, hashedPassword]);

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            userId: result.insertId
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;