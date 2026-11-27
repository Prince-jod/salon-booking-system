const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;

// Returns the mail transporter, or null if email is not configured in .env
const getTransporter = () => {
    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        return null;
    }

    if (transporter === null) {
        const port = Number(process.env.EMAIL_PORT) || 587;

        transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: port,
            secure: port === 465,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
    }

    return transporter;
};

module.exports = { getTransporter };
