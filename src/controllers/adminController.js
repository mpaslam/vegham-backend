
const Shop = require('../models/Shop');

// Get all shops with optional status filter
const getAllShops = async (req, res) => {
      try {
            const { status } = req.query;

            const filter = {};

            if (status) {
                  if (!['pending', 'approved', 'rejected'].includes(status)) {
                        return res.status(400).json({
                              success: false,
                              message: 'Invalid shop status',
                        });
                  }

                  filter.status = status;
            }

            const shops = await Shop.find(filter)
                  .populate('owner', 'name email')
                  .sort({ createdAt: -1 });

            return res.status(200).json({
                  success: true,
                  count: shops.length,
                  shops,
            });
      } catch (error) {
            console.error('Get shops error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch shops',
            });
      }
};

// Approve a shop
const approveShop = async (req, res) => {
      try {
            const shop = await Shop.findById(req.params.id);

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'Shop not found',
                  });
            }

            shop.status = 'approved';
            shop.rejectionReason = '';

            await shop.save();

            return res.status(200).json({
                  success: true,
                  message: 'Shop approved successfully',
                  shop,
            });
      } catch (error) {
            console.error('Approve shop error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to approve shop',
            });
      }
};

// Reject a shop
const rejectShop = async (req, res) => {
      try {
            const { reason } = req.body;

            if (!reason || !reason.trim()) {
                  return res.status(400).json({
                        success: false,
                        message: 'Rejection reason is required',
                  });
            }

            const shop = await Shop.findById(req.params.id);

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'Shop not found',
                  });
            }

            shop.status = 'rejected';
            shop.rejectionReason = reason.trim();

            await shop.save();

            return res.status(200).json({
                  success: true,
                  message: 'Shop rejected successfully',
                  shop,
            });
      } catch (error) {
            console.error('Reject shop error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to reject shop',
            });
      }
};

// Activate or deactivate an approved shop
const updateShopActiveStatus = async (req, res) => {
      try {
            const { isActive } = req.body;

            if (typeof isActive !== 'boolean') {
                  return res.status(400).json({
                        success: false,
                        message: 'isActive must be true or false',
                  });
            }

            const shop = await Shop.findById(req.params.id);

            if (!shop) {
                  return res.status(404).json({
                        success: false,
                        message: 'Shop not found',
                  });
            }

            if (shop.status !== 'approved') {
                  return res.status(400).json({
                        success: false,
                        message: 'Only approved shops can be activated or deactivated',
                  });
            }

            shop.isActive = isActive;
            await shop.save();

            return res.status(200).json({
                  success: true,
                  message: `Shop ${isActive ? 'activated' : 'deactivated'} successfully`,
                  shop,
            });
      } catch (error) {
            console.error('Update shop status error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to update shop status',
            });
      }
};

module.exports = {
      getAllShops,
      approveShop,
      rejectShop,
      updateShopActiveStatus,
};
