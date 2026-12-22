
const mongoose = require('mongoose');
const { getDefaultBusinessHours } = require('../utils/businessHours');

const dayHoursSchema = new mongoose.Schema(
      {
            isOpen: {
                  type: Boolean,
                  required: true,
            },
            openTime: {
                  type: String,
                  default: null,
            },
            closeTime: {
                  type: String,
                  default: null,
            },
      },
      { _id: false }
);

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
            businessHours: {
                  type: {
                        monday: { type: dayHoursSchema, required: true },
                        tuesday: { type: dayHoursSchema, required: true },
                        wednesday: { type: dayHoursSchema, required: true },
                        thursday: { type: dayHoursSchema, required: true },
                        friday: { type: dayHoursSchema, required: true },
                        saturday: { type: dayHoursSchema, required: true },
                        sunday: { type: dayHoursSchema, required: true },
                  },
                  default: getDefaultBusinessHours,
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('Shop', shopSchema);
