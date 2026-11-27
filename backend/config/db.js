const { Sequelize } = require('sequelize');
require('dotenv').config();

// Optional settings for cloud databases (Aiven, Railway, ...):
//   DB_PORT=12345   -> if the database does not use the default port 3306
//   DB_SSL=true     -> if the database requires a secure connection
const options = {
    host: process.env.DB_HOST,
    dialect: process.env.DB_DIALECT,
    logging: false
};

if (process.env.DB_PORT) {
    options.port = Number(process.env.DB_PORT);
}

if (process.env.DB_SSL === 'true') {
    options.dialectOptions = {
        ssl: {
            require: true,
            rejectUnauthorized: false
        }
    };
}

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    options
);

const connectDB = async () => {
    try {
        await sequelize.authenticate();
        console.log("MySQL connected successfully");
    } catch (error) {
        console.error("Database connection failed:", error);
        throw error;
    }
};

module.exports = { sequelize, connectDB };
