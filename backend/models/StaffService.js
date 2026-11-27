const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const StaffService = sequelize.define('StaffService', {
    staffId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: 'unique_staff_service'
    },

    serviceId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: 'unique_staff_service'
    }
}, {
    tableName: 'staff_services',
    timestamps: true
});

module.exports = StaffService;