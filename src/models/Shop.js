
const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema(
      {
            owner: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'User',
                  required: true,
                  unique: true,
            },
            shopName: {
                  type: String,
                  required: true,
                  trim: true,
            },
            ownerName: {
                  type: String,
                  required: true,
                  trim: true,
            },
            phone: {
                  type: String,
                  required: true,
                  trim: true,
            },
            email: {
                  type: String,
                  lowercase: true,
                  trim: true,
            },
            category: {
                  type: String,
                  required: true,
                  trim: true,
            },
            address: {
                  type: String,
                  required: true,
                  trim: true,
            },
            deliveryZone: {
                  type: String,
                  required: true,
                  trim: true,
            },
            shopImage: {
                  type: String,
                  default: '',
            },
            location: {
                  latitude: Number,
                  longitude: Number,
            },
            status: {
                  type: String,
                  enum: ['pending', 'approved', 'rejected'],
                  default: 'pending',
            },
            isActive: {
                  type: Boolean,
                  default: true,
            },
            rejectionReason: {
                  type: String,
                  default: '',
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('Shop', shopSchema);
