const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Staff = sequelize.define('Staff', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true
    },

    specialization: {
        type: DataTypes.STRING,
        allowNull: false
    },

    experience: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },

    bio: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    isAvailable: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }

}, {
    tableName: 'staff',
    timestamps: true
});

module.exports = Staff;