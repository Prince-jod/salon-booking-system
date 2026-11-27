const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Appointment = sequelize.define('Appointment', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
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

    appointmentDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },

    startTime: {
        type: DataTypes.TIME,
        allowNull: false
    },

    endTime: {
        type: DataTypes.TIME,
        allowNull: false
    },

    // Price is copied from the service at booking time.
    // If the service price changes later, old appointments stay correct.
    price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },

    status: {
        type: DataTypes.ENUM('pending', 'confirmed', 'cancelled', 'completed'),
        allowNull: false,
        defaultValue: 'pending'
    },

    paymentStatus: {
        type: DataTypes.ENUM('unpaid', 'paid', 'refunded'),
        allowNull: false,
        defaultValue: 'unpaid'
    },

    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    cancelReason: {
        type: DataTypes.STRING,
        allowNull: true
    },

    // Becomes true after the reminder email is sent
    reminderSent: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }

}, {
    tableName: 'appointments',
    timestamps: true
});

module.exports = Appointment;
