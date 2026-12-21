
const Shop = require('../models/Shop');
const Product = require('../models/Product');

const getDashboardStats = async (req, res) => {
      try {
            const [
                  totalShops,
                  pendingShops,
                  approvedShops,
                  rejectedShops,
                  activeShops,
                  inactiveShops,
                  totalProducts,
                  availableProducts,
            ] = await Promise.all([
                  Shop.countDocuments(),
                  Shop.countDocuments({ status: 'pending' }),
                  Shop.countDocuments({ status: 'approved' }),
                  Shop.countDocuments({ status: 'rejected' }),
                  Shop.countDocuments({ status: 'approved', isActive: true }),
                  Shop.countDocuments({ status: 'approved', isActive: false }),
                  Product.countDocuments(),
                  Product.countDocuments({ isAvailable: true }),
            ]);

            return res.status(200).json({
                  success: true,
                  stats: {
                        shops: {
                              total: totalShops,
                              pending: pendingShops,
                              approved: approvedShops,
                              rejected: rejectedShops,
                              active: activeShops,
                              inactive: inactiveShops,
                        },
                        products: {
                              total: totalProducts,
                              available: availableProducts,
                              unavailable: totalProducts - availableProducts,
                        },
                  },
            });
      } catch (error) {
            console.error('Dashboard stats error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch dashboard statistics',
            });
      }
};

module.exports = { getDashboardStats };
