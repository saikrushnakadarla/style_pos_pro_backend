const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all inventory items (with optional filters)
router.get('/', async (req, res) => {
    try {
        const { companyId, search } = req.query;
        console.log('📞 GET /inventory - Company ID filter:', companyId);
        
        let query = 'SELECT * FROM inventory WHERE 1=1';
        let params = [];
        
        if (companyId) {
            query += ' AND company_id = ?';
            params.push(companyId);
            console.log('🔍 Filtering inventory by company_id:', companyId);
        }
        
        if (search) {
            query += ' AND (item_name LIKE ? OR barcode LIKE ? OR brand LIKE ? OR category LIKE ? OR dno LIKE ? OR color LIKE ?)';
            const searchPattern = `%${search}%`;
            params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
        }
        
        query += ' ORDER BY created_at DESC';
        
        const [items] = await db.query(query, params);
        console.log(`✅ Found ${items.length} inventory items`);
        
        // Calculate available quantity for each item
        const itemsWithAvailability = items.map(item => ({
            ...item,
            available_qty: (item.opening_stock + item.stock_in) - item.stock_out
        }));
        
        res.json({
            success: true,
            items: itemsWithAvailability
        });
    } catch (error) {
        console.error('❌ Error fetching inventory:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get single inventory item by ID
router.get('/:id', async (req, res) => {
    try {
        const itemId = req.params.id;
        console.log('📞 GET /inventory/:id - ID:', itemId);
        
        const query = 'SELECT * FROM inventory WHERE id = ?';
        const [items] = await db.query(query, [itemId]);
        
        if (items.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inventory item not found'
            });
        }
        
        const item = items[0];
        item.available_qty = (item.opening_stock + item.stock_in) - item.stock_out;
        
        console.log('✅ Inventory item found:', item);
        res.json({
            success: true,
            item: item
        });
    } catch (error) {
        console.error('❌ Error fetching inventory item:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create new inventory item
router.post('/', async (req, res) => {
    try {
        const {
            itemName, dno, size, color, barcode,
            purchasePrice, salePrice, mrp, taxPercent,
            brand, category, uom, openingStock, stockIn, stockOut,
            company_id, user_id
        } = req.body;
        
        console.log('📝 POST /inventory - Creating new inventory item');
        console.log('Received data:', { itemName, barcode, company_id, user_id });
        
        // Validation
        if (!itemName || !barcode) {
            console.log('❌ Validation failed: Item name and barcode are required');
            return res.status(400).json({
                success: false,
                message: 'Item name and barcode are required'
            });
        }
        
        if (!company_id) {
            console.log('⚠️ Warning: No company_id provided for inventory item');
        }
        
        // Check if barcode already exists for this company
        if (company_id && barcode) {
            const [existing] = await db.query(
                'SELECT id FROM inventory WHERE barcode = ? AND company_id = ?',
                [barcode, company_id]
            );
            
            if (existing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Item with this barcode already exists for this company'
                });
            }
        }
        
        const query = `
            INSERT INTO inventory (
                item_name, dno, size, color, barcode,
                purchase_price, sale_price, mrp, tax_percent,
                brand, category, uom, opening_stock, stock_in, stock_out,
                company_id, user_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [result] = await db.query(query, [
            itemName, dno || null, size || null, color || null, barcode,
            purchasePrice || 0, salePrice || 0, mrp || 0, taxPercent || 0,
            brand || null, category || null, uom || 'PCS', openingStock || 0, 
            stockIn || 0, stockOut || 0,
            company_id || null, user_id || null
        ]);
        
        const newId = result.insertId;
        console.log('✅ Inventory item created with ID:', newId);
        
        // Fetch the created item
        const [newItem] = await db.query('SELECT * FROM inventory WHERE id = ?', [newId]);
        
        const itemWithAvailability = {
            ...newItem[0],
            available_qty: (newItem[0].opening_stock + newItem[0].stock_in) - newItem[0].stock_out
        };
        
        console.log('📦 Inventory data saved:', itemWithAvailability);
        
        res.status(201).json({
            success: true,
            message: 'Inventory item created successfully',
            item: itemWithAvailability
        });
    } catch (error) {
        console.error('❌ Error creating inventory item:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update inventory item
router.put('/:id', async (req, res) => {
    try {
        const itemId = req.params.id;
        const {
            itemName, dno, size, color, barcode,
            purchasePrice, salePrice, mrp, taxPercent,
            brand, category, uom, openingStock, stockIn, stockOut,
            company_id
        } = req.body;
        
        console.log('✏️ PUT /inventory/:id - Updating inventory item:', itemId);
        console.log('Update data:', { itemName, barcode });
        
        if (!itemName || !barcode) {
            return res.status(400).json({
                success: false,
                message: 'Item name and barcode are required'
            });
        }
        
        // Check if item exists
        const [existing] = await db.query('SELECT id, company_id FROM inventory WHERE id = ?', [itemId]);
        
        if (existing.length === 0) {
            console.log('❌ Inventory item not found:', itemId);
            return res.status(404).json({
                success: false,
                message: 'Inventory item not found'
            });
        }
        
        // Check if barcode already exists for another item in the same company
        const existingCompanyId = existing[0].company_id || company_id;
        if (barcode && existingCompanyId) {
            const [duplicate] = await db.query(
                'SELECT id FROM inventory WHERE barcode = ? AND company_id = ? AND id != ?',
                [barcode, existingCompanyId, itemId]
            );
            
            if (duplicate.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Another item with this barcode already exists for this company'
                });
            }
        }
        
        const query = `
            UPDATE inventory SET
                item_name = ?, dno = ?, size = ?, color = ?, barcode = ?,
                purchase_price = ?, sale_price = ?, mrp = ?, tax_percent = ?,
                brand = ?, category = ?, uom = ?, opening_stock = ?, stock_in = ?, stock_out = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        await db.query(query, [
            itemName, dno || null, size || null, color || null, barcode,
            purchasePrice || 0, salePrice || 0, mrp || 0, taxPercent || 0,
            brand || null, category || null, uom || 'PCS', openingStock || 0, 
            stockIn || 0, stockOut || 0,
            itemId
        ]);
        
        console.log('✅ Inventory item updated successfully:', itemId);
        
        // Fetch updated item
        const [updated] = await db.query('SELECT * FROM inventory WHERE id = ?', [itemId]);
        
        const itemWithAvailability = {
            ...updated[0],
            available_qty: (updated[0].opening_stock + updated[0].stock_in) - updated[0].stock_out
        };
        
        res.json({
            success: true,
            message: 'Inventory item updated successfully',
            item: itemWithAvailability
        });
    } catch (error) {
        console.error('❌ Error updating inventory item:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete inventory item
router.delete('/:id', async (req, res) => {
    try {
        const itemId = req.params.id;
        console.log('🗑️ DELETE /inventory/:id - Deleting inventory item:', itemId);
        
        const query = 'DELETE FROM inventory WHERE id = ?';
        const [result] = await db.query(query, [itemId]);
        
        if (result.affectedRows === 0) {
            console.log('❌ Inventory item not found:', itemId);
            return res.status(404).json({
                success: false,
                message: 'Inventory item not found'
            });
        }
        
        console.log('✅ Inventory item deleted successfully:', itemId);
        res.json({
            success: true,
            message: 'Inventory item deleted successfully'
        });
    } catch (error) {
        console.error('❌ Error deleting inventory item:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update stock quantities (for purchase/sale operations)
router.patch('/:id/stock', async (req, res) => {
    try {
        const itemId = req.params.id;
        const { stockIn, stockOut } = req.body;
        
        console.log('📦 PATCH /inventory/:id/stock - Updating stock for item:', itemId);
        
        // Get current item
        const [items] = await db.query('SELECT * FROM inventory WHERE id = ?', [itemId]);
        
        if (items.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Inventory item not found'
            });
        }
        
        const currentItem = items[0];
        const updates = [];
        const params = [];
        
        if (stockIn !== undefined) {
            updates.push('stock_in = stock_in + ?');
            params.push(stockIn);
        }
        
        if (stockOut !== undefined) {
            updates.push('stock_out = stock_out + ?');
            params.push(stockOut);
        }
        
        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No stock updates provided'
            });
        }
        
        params.push(itemId);
        const query = `UPDATE inventory SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
        
        await db.query(query, params);
        
        // Fetch updated item
        const [updated] = await db.query('SELECT * FROM inventory WHERE id = ?', [itemId]);
        
        const itemWithAvailability = {
            ...updated[0],
            available_qty: (updated[0].opening_stock + updated[0].stock_in) - updated[0].stock_out
        };
        
        res.json({
            success: true,
            message: 'Stock updated successfully',
            item: itemWithAvailability
        });
    } catch (error) {
        console.error('❌ Error updating stock:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;