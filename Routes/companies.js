const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db'); // Direct import of database

// Get all companies
router.get('/', async (req, res) => {
    try {
        const query = 'SELECT * FROM companies ORDER BY created_at DESC';
        const [companies] = await db.query(query);
        
        res.json({
            success: true,
            companies: companies
        });
    } catch (error) {
        console.error('Error fetching companies:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get single company by ID
router.get('/:id', async (req, res) => {
    try {
        const companyId = req.params.id;
        
        const query = 'SELECT * FROM companies WHERE id = ?';
        const [companies] = await db.query(query, [companyId]);
        
        if (companies.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }
        
        res.json({
            success: true,
            company: companies[0]
        });
    } catch (error) {
        console.error('Error fetching company:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create new company
router.post('/', async (req, res) => {
    try {
        const {
            name, phone, mobile, email, address, address2, city, pinCode,
            district, state, stateCode, gstin, bankName, accountNo, ifsc,
            branchName, upiId, payeeName, user_id
        } = req.body;
        
        // Validation
        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Company name is required'
            });
        }
        
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        
        const query = `
            INSERT INTO companies (
                id, user_id, name, phone, mobile, email, address, address2, city, pinCode,
                district, state, stateCode, gstin, bankName, accountNo, ifsc, branchName, upiId, payeeName, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        await db.query(query, [
            id, user_id || null, name, phone || null, mobile || null, email || null,
            address || null, address2 || null, city || null, pinCode || null,
            district || null, state || null, stateCode || null, gstin || null,
            bankName || null, accountNo || null, ifsc || null, branchName || null,
            upiId || null, payeeName || null, createdAt
        ]);
        
        // Fetch the created company
        const [newCompany] = await db.query('SELECT * FROM companies WHERE id = ?', [id]);
        
        res.status(201).json({
            success: true,
            message: 'Company created successfully',
            company: newCompany[0]
        });
    } catch (error) {
        console.error('Error creating company:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update company
router.put('/:id', async (req, res) => {
    try {
        const companyId = req.params.id;
        const {
            name, phone, mobile, email, address, address2, city, pinCode,
            district, state, stateCode, gstin, bankName, accountNo, ifsc,
            branchName, upiId, payeeName
        } = req.body;
        
        // Check if company exists
        const [existing] = await db.query('SELECT id FROM companies WHERE id = ?', [companyId]);
        
        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }
        
        const query = `
            UPDATE companies SET
                name = ?, phone = ?, mobile = ?, email = ?, address = ?, address2 = ?,
                city = ?, pinCode = ?, district = ?, state = ?, stateCode = ?,
                gstin = ?, bankName = ?, accountNo = ?, ifsc = ?, branchName = ?,
                upiId = ?, payeeName = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        await db.query(query, [
            name, phone || null, mobile || null, email || null, address || null,
            address2 || null, city || null, pinCode || null, district || null,
            state || null, stateCode || null, gstin || null, bankName || null,
            accountNo || null, ifsc || null, branchName || null, upiId || null,
            payeeName || null, companyId
        ]);
        
        // Fetch updated company
        const [updated] = await db.query('SELECT * FROM companies WHERE id = ?', [companyId]);
        
        res.json({
            success: true,
            message: 'Company updated successfully',
            company: updated[0]
        });
    } catch (error) {
        console.error('Error updating company:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete company
router.delete('/:id', async (req, res) => {
    try {
        const companyId = req.params.id;
        
        const query = 'DELETE FROM companies WHERE id = ?';
        const [result] = await db.query(query, [companyId]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Company deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting company:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;