const mongoose = require('mongoose');
const Product = require('../models/Product');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const shopPopulateOptions = {
      path: 'shop',
      select: 'shopName ownerName phone email category deliveryZone status isActive owner',
      populate: {
            path: 'owner',
            select: 'name email role',
      },
};

// Get all products across all shops with search, filters, and pagination
const getAllProducts = async (req, res) => {
      try {
            const { search, availability, category, shopId } = req.query;

            const page = Math.max(1, parseInt(req.query.page, 10) || 1);
            const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
            const skip = (page - 1) * limit;

            const filter = {};

            if (search && search.trim()) {
                  filter.name = {
                        $regex: new RegExp(escapeRegex(search.trim()), 'i'),
                  };
            }

            if (availability !== undefined && availability !== '') {
                  if (availability === 'available') {
                        filter.isAvailable = true;
                  } else if (availability === 'unavailable') {
                        filter.isAvailable = false;
                  } else {
                        return res.status(400).json({
                              success: false,
                              message: 'Invalid availability filter. Use available or unavailable',
                        });
                  }
            }

            if (category && category.trim()) {
                  filter.category = {
                        $regex: new RegExp(`^${escapeRegex(category.trim())}$`, 'i'),
                  };
            }

            if (shopId !== undefined && shopId !== '') {
                  if (!mongoose.Types.ObjectId.isValid(shopId)) {
                        return res.status(400).json({
                              success: false,
                              message: 'Invalid shop ID',
                        });
                  }

                  filter.shop = shopId;
            }

            const [products, total] = await Promise.all([
                  Product.find(filter)
                        .populate(shopPopulateOptions)
                        .sort({ createdAt: -1 })
                        .skip(skip)
                        .limit(limit),
                  Product.countDocuments(filter),
            ]);

            const totalPages = Math.ceil(total / limit) || 1;

            return res.status(200).json({
                  success: true,
                  count: products.length,
                  total,
                  pagination: {
                        total,
                        page,
                        limit,
                        totalPages,
                        hasNextPage: page < totalPages,
                        hasPrevPage: page > 1,
                  },
                  products,
            });
      } catch (error) {
            console.error('Admin get products error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch products',
            });
      }
};

// Get single product details with shop info
const getProductById = async (req, res) => {
      try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Invalid product ID',
                  });
            }

            const product = await Product.findById(id).populate(shopPopulateOptions);

            if (!product) {
                  return res.status(404).json({
                        success: false,
                        message: 'Product not found',
                  });
            }

            return res.status(200).json({
                  success: true,
                  product,
            });
      } catch (error) {
            console.error('Admin get product details error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch product details',
            });
      }
};

// Update product availability
const updateProductAvailability = async (req, res) => {
      try {
            const { id } = req.params;
            const { isAvailable } = req.body;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Invalid product ID',
                  });
            }

            if (typeof isAvailable !== 'boolean') {
                  return res.status(400).json({
                        success: false,
                        message: 'isAvailable must be true or false',
                  });
            }

            const product = await Product.findByIdAndUpdate(
                  id,
                  { $set: { isAvailable } },
                  { new: true }
            ).populate(shopPopulateOptions);

            if (!product) {
                  return res.status(404).json({
                        success: false,
                        message: 'Product not found',
                  });
            }

            return res.status(200).json({
                  success: true,
                  message: `Product marked as ${isAvailable ? 'available' : 'unavailable'}`,
                  product,
            });
      } catch (error) {
            console.error('Admin update product availability error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to update product availability',
            });
      }
};

// Delete product
const deleteProductByAdmin = async (req, res) => {
      try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Invalid product ID',
                  });
            }

            const product = await Product.findByIdAndDelete(id);

            if (!product) {
                  return res.status(404).json({
                        success: false,
                        message: 'Product not found',
                  });
            }

            return res.status(200).json({
                  success: true,
                  message: 'Product deleted successfully',
            });
      } catch (error) {
            console.error('Admin delete product error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to delete product',
            });
      }
};

module.exports = {
      getAllProducts,
      getProductById,
      updateProductAvailability,
      deleteProductByAdmin,
};
