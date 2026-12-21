
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const shopRoutes = require('./routes/shopRoutes');
const adminRoutes = require('./routes/adminRoutes');
const productRoutes = require('./routes/productRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminProductRoutes = require('./routes/adminProductRoutes');
const adminOwnerRoutes = require('./routes/adminOwnerRoutes');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
      res.status(200).json({
            success: true,
            message: 'VEGHAM DELIVERY API is running',
      });
});

app.use('/api/admin/dashboard', dashboardRoutes);
app.use('/api/admin/products', adminProductRoutes);
app.use('/api/admin/owners', adminOwnerRoutes);
app.use('/api/products', productRoutes);

// Authentication routes
app.use('/api/auth', authRoutes);

// Shop routes
app.use('/api/shops', shopRoutes);

// 404 handler
app.use((req, res) => {
      res.status(404).json({
            success: false,
            message: 'Route not found',
      });
});

module.exports = app;
