const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

// One row for every Razorpay order we create.
// A customer can try paying more than once, so one appointment
// can have more than one payment row.
const Payment = sequelize.define('Payment', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    appointmentId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    customerId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    razorpayOrderId: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },

    razorpayPaymentId: {
        type: DataTypes.STRING,
        allowNull: true
    },

    razorpaySignature: {
        type: DataTypes.STRING,
        allowNull: true
    },

    // Amount in rupees (not paise)
    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },

    currency: {
        type: DataTypes.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
    },

    status: {
        type: DataTypes.ENUM('created', 'paid', 'failed'),
        allowNull: false,
        defaultValue: 'created'
    }

}, {
    tableName: 'payments',
    timestamps: true
});

module.exports = Payment;
