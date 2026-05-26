const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Import database connection
const db = require('./db');

// Set database connection in app.locals so routes can access it
app.locals.db = db;

// Import user routes
const userRoutes = require('./Routes/userroutes');
const companiesRoutes = require('./Routes/companies');
const customersRouter = require('./Routes/customers');
const inventoryRoutes = require('./Routes/inventory');

// Routes
app.use('/api/users', userRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/customers', customersRouter);
app.use('/api/inventory', inventoryRoutes);

// Test route
app.get('/', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Server is running!',
        endpoints: {
            login: 'POST /api/users/login',
            register: 'POST /api/users/register',
            users: 'GET /api/users',
            companies: 'GET /api/companies'
        }
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        success: false, 
        message: 'Something went wrong!' 
    });
});

app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📝 API endpoints:`);
    console.log(`   POST   http://localhost:${PORT}/api/users/login`);
    console.log(`   POST   http://localhost:${PORT}/api/users/register`);
    console.log(`   GET    http://localhost:${PORT}/api/users`);
    console.log(`   GET    http://localhost:${PORT}/api/companies`);
    console.log(`   POST   http://localhost:${PORT}/api/companies`);
    console.log(`\n💡 Make sure your database 'style_pos_pro' exists\n`);
});