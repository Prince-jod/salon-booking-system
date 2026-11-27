const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Review = sequelize.define('Review', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    // unique = one review per appointment
    appointmentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
    },

    customerId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    staffId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    serviceId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    rating: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1,
            max: 5
        }
    },

    comment: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    // Reply written by admin or by the staff member
    reply: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    repliedAt: {
        type: DataTypes.DATE,
        allowNull: true
    }

}, {
    tableName: 'reviews',
    timestamps: true
});

module.exports = Review;
