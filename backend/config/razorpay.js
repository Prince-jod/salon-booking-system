const Razorpay = require('razorpay');
require('dotenv').config();

let razorpayInstance = null;

// Creates the Razorpay client the first time it is needed.
// If the keys are missing in .env we return null instead of crashing
// the whole server at startup.
const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return null;
    }

    if (razorpayInstance === null) {
        razorpayInstance = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });
    }

    return razorpayInstance;
};

module.exports = { getRazorpay };
