const mongoose = require('mongoose');
const User = require('../models/User');
const Shop = require('../models/Shop');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Get all owners with optional search, status filter, and pagination
const getAllOwners = async (req, res) => {
      try {
            const { search, status } = req.query;

            const page = Math.max(1, parseInt(req.query.page, 10) || 1);
            const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
            const skip = (page - 1) * limit;

            const filter = { role: 'owner' };

            if (status !== undefined && status !== '') {
                  if (status === 'active') {
                        filter.isActive = true;
                  } else if (status === 'inactive') {
                        filter.isActive = false;
                  } else {
                        return res.status(400).json({
                              success: false,
                              message: 'Invalid status filter. Use active or inactive',
                        });
                  }
            }

            if (search && search.trim()) {
                  const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
                  const matchingShops = await Shop.find({
                        phone: { $regex: searchRegex },
                  }).select('owner');

                  const matchingOwnerIds = matchingShops.map((shop) => shop.owner);

                  filter.$or = [
                        { name: { $regex: searchRegex } },
                        { email: { $regex: searchRegex } },
                        ...(matchingOwnerIds.length > 0
                              ? [{ _id: { $in: matchingOwnerIds } }]
                              : []),
                  ];
            }

            const [owners, total] = await Promise.all([
                  User.find(filter)
                        .select('-password')
                        .sort({ createdAt: -1 })
                        .skip(skip)
                        .limit(limit)
                        .lean(),
                  User.countDocuments(filter),
            ]);

            const ownerIds = owners.map((owner) => owner._id);
            const shops = ownerIds.length > 0
                  ? await Shop.find({ owner: { $in: ownerIds } }).lean()
                  : [];

            const shopByOwnerId = new Map(
                  shops.map((shop) => [shop.owner.toString(), shop])
            );

            const ownersWithShops = owners.map((owner) => ({
                  ...owner,
                  shop: shopByOwnerId.get(owner._id.toString()) || null,
            }));

            const totalPages = Math.ceil(total / limit) || 1;

            return res.status(200).json({
                  success: true,
                  count: ownersWithShops.length,
                  total,
                  pagination: {
                        total,
                        page,
                        limit,
                        totalPages,
                        hasNextPage: page < totalPages,
                        hasPrevPage: page > 1,
                  },
                  owners: ownersWithShops,
            });
      } catch (error) {
            console.error('Admin get owners error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch owners',
            });
      }
};

// Get single owner details and associated shop
const getOwnerById = async (req, res) => {
      try {
            const { id } = req.params;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Invalid owner ID',
                  });
            }

            const owner = await User.findOne({ _id: id, role: 'owner' })
                  .select('-password')
                  .lean();

            if (!owner) {
                  return res.status(404).json({
                        success: false,
                        message: 'Owner not found',
                  });
            }

            const shop = await Shop.findOne({ owner: id }).lean();

            return res.status(200).json({
                  success: true,
                  owner: {
                        ...owner,
                        shop: shop || null,
                  },
            });
      } catch (error) {
            console.error('Admin get owner details error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to fetch owner details',
            });
      }
};

// Activate or deactivate an owner account
const updateOwnerStatus = async (req, res) => {
      try {
            const { id } = req.params;
            const { isActive } = req.body;

            if (!mongoose.Types.ObjectId.isValid(id)) {
                  return res.status(400).json({
                        success: false,
                        message: 'Invalid owner ID',
                  });
            }

            if (typeof isActive !== 'boolean') {
                  return res.status(400).json({
                        success: false,
                        message: 'isActive must be true or false',
                  });
            }

            if (req.user._id.toString() === id && isActive === false) {
                  return res.status(400).json({
                        success: false,
                        message: 'You cannot deactivate your own account',
                  });
            }

            const user = await User.findById(id).select('-password');

            if (!user) {
                  return res.status(404).json({
                        success: false,
                        message: 'Owner not found',
                  });
            }

            if (user.role !== 'owner') {
                  return res.status(400).json({
                        success: false,
                        message: 'Only owner accounts can be updated',
                  });
            }

            user.isActive = isActive;
            await user.save();

            const shop = await Shop.findOne({ owner: user._id }).lean();
            const ownerObj = user.toObject();
            delete ownerObj.password;

            return res.status(200).json({
                  success: true,
                  message: `Owner account ${isActive ? 'activated' : 'deactivated'} successfully`,
                  owner: {
                        ...ownerObj,
                        shop: shop || null,
                  },
            });
      } catch (error) {
            console.error('Admin update owner status error:', error);

            return res.status(500).json({
                  success: false,
                  message: 'Failed to update owner status',
            });
      }
};

module.exports = {
      getAllOwners,
      getOwnerById,
      updateOwnerStatus,
};
