const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const StaffAvailability = sequelize.define('StaffAvailability', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    staffId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },

    dayOfWeek: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 0,
            max: 6
        }
    },

    startTime: {
        type: DataTypes.TIME,
        allowNull: false
    },

    endTime: {
        type: DataTypes.TIME,
        allowNull: false
    }

}, {
    tableName: 'staff_availabilities',
    timestamps: true
});

module.exports = StaffAvailability;