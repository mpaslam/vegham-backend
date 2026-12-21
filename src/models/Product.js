
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
      {
            shop: {
                  type: mongoose.Schema.Types.ObjectId,
                  ref: 'Shop',
                  required: true,
                  index: true,
            },
            name: {
                  type: String,
                  required: true,
                  trim: true,
            },
            image: {
                  type: String,
                  default: '',
            },
            category: {
                  type: String,
                  required: true,
                  trim: true,
            },
            sellingPrice: {
                  type: Number,
                  required: true,
                  min: 0,
            },
            offerPrice: {
                  type: Number,
                  default: null,
                  validate: {
                        validator: function (value) {
                              return value === null || value <= this.sellingPrice;
                        },
                        message: 'Offer price cannot exceed selling price',
                  },
            },
            unit: {
                  type: String,
                  required: true,
                  trim: true,
            },
            quantity: {
                  type: Number,
                  required: true,
                  min: 0,
                  default: 0,
            },
            description: {
                  type: String,
                  default: '',
                  trim: true,
            },
            isAvailable: {
                  type: Boolean,
                  default: true,
            },
      },
      { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
