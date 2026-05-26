const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all customers (with optional companyId filter)
router.get('/', async (req, res) => {
    try {
        const { companyId } = req.query;
        console.log('📞 GET /customers - Company ID filter:', companyId);
        
        let query = 'SELECT * FROM customers ORDER BY created_at DESC';
        let params = [];
        
        if (companyId) {
            query = 'SELECT * FROM customers WHERE company_id = ? ORDER BY created_at DESC';
            params = [companyId];
            console.log('🔍 Filtering customers by company_id:', companyId);
        }
        
        const [customers] = await db.query(query, params);
        console.log(`✅ Found ${customers.length} customers`);
        
        res.json({
            success: true,
            customers: customers
        });
    } catch (error) {
        console.error('❌ Error fetching customers:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get single customer by ID
router.get('/:id', async (req, res) => {
    try {
        const customerId = req.params.id;
        console.log('📞 GET /customers/:id - ID:', customerId);
        
        const query = 'SELECT * FROM customers WHERE id = ?';
        const [customers] = await db.query(query, [customerId]);
        
        if (customers.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        
        console.log('✅ Customer found:', customers[0]);
        res.json({
            success: true,
            customer: customers[0]
        });
    } catch (error) {
        console.error('❌ Error fetching customer:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create new customer
router.post('/', async (req, res) => {
    try {
        const {
            name, phone, email, address, gstin, company_id, user_id
        } = req.body;
        
        console.log('📝 POST /customers - Creating new customer');
        console.log('Received data:', { name, phone, email, address, gstin, company_id, user_id });
        
        // Validation
        if (!name || !phone) {
            console.log('❌ Validation failed: Name and phone are required');
            return res.status(400).json({
                success: false,
                message: 'Name and phone are required'
            });
        }
        
        if (!company_id) {
            console.log('⚠️ Warning: No company_id provided for customer');
        }
        
        if (!user_id) {
            console.log('⚠️ Warning: No user_id provided for customer');
        }
        
        // Remove ID from INSERT - let MySQL auto-increment it
        const query = `
            INSERT INTO customers (
                user_id, company_id, name, phone, email, address, gstin
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [result] = await db.query(query, [
            user_id || null, 
            company_id || null, 
            name, 
            phone, 
            email || null,
            address || null, 
            gstin || null
        ]);
        
        const newId = result.insertId;
        console.log('✅ Customer created with ID:', newId);
        
        // Fetch the created customer
        const [newCustomer] = await db.query('SELECT * FROM customers WHERE id = ?', [newId]);
        
        console.log('📦 Customer data saved:', newCustomer[0]);
        
        res.status(201).json({
            success: true,
            message: 'Customer created successfully',
            customer: newCustomer[0]
        });
    } catch (error) {
        console.error('❌ Error creating customer:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update customer
router.put('/:id', async (req, res) => {
    try {
        const customerId = req.params.id;
        const {
            name, phone, email, address, gstin
        } = req.body;
        
        console.log('✏️ PUT /customers/:id - Updating customer:', customerId);
        console.log('Update data:', { name, phone, email, address, gstin });
        
        if (!name || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Name and phone are required'
            });
        }
        
        // Check if customer exists
        const [existing] = await db.query('SELECT id FROM customers WHERE id = ?', [customerId]);
        
        if (existing.length === 0) {
            console.log('❌ Customer not found:', customerId);
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        
        const query = `
            UPDATE customers SET
                name = ?, phone = ?, email = ?, address = ?, gstin = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        await db.query(query, [
            name, phone, email || null, address || null, gstin || null, customerId
        ]);
        
        console.log('✅ Customer updated successfully:', customerId);
        
        // Fetch updated customer
        const [updated] = await db.query('SELECT * FROM customers WHERE id = ?', [customerId]);
        
        res.json({
            success: true,
            message: 'Customer updated successfully',
            customer: updated[0]
        });
    } catch (error) {
        console.error('❌ Error updating customer:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete customer
router.delete('/:id', async (req, res) => {
    try {
        const customerId = req.params.id;
        console.log('🗑️ DELETE /customers/:id - Deleting customer:', customerId);
        
        const query = 'DELETE FROM customers WHERE id = ?';
        const [result] = await db.query(query, [customerId]);
        
        if (result.affectedRows === 0) {
            console.log('❌ Customer not found:', customerId);
            return res.status(404).json({
                success: false,
                message: 'Customer not found'
            });
        }
        
        console.log('✅ Customer deleted successfully:', customerId);
        res.json({
            success: true,
            message: 'Customer deleted successfully'
        });
    } catch (error) {
        console.error('❌ Error deleting customer:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;