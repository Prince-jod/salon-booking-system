const crypto = require('crypto');

const { Appointment, Payment } = require('../models/associations');
const { sequelize } = require('../config/db');
const { getRazorpay } = require('../config/razorpay');
const { sendConfirmationEmail } = require('../services/emailService');

// 1. Create a Razorpay order for an appointment (customer)
// Body: { "appointmentId": 1 }
//
// The amount always comes from OUR database, never from the frontend.
const createOrder = async (req, res) => {
    try {
        const { appointmentId } = req.body;

        if (!appointmentId) {
            return res.status(400).json({
                message: 'appointmentId is required'
            });
        }

        const appointment = await Appointment.findByPk(appointmentId);

        if (!appointment) {
            return res.status(404).json({
                message: 'Appointment not found'
            });
        }

        if (appointment.customerId !== req.user.id) {
            return res.status(403).json({
                message: 'You can only pay for your own appointments'
            });
        }

        if (appointment.status !== 'pending') {
            return res.status(400).json({
                message: 'Payment is only allowed for pending appointments. Current status: ' + appointment.status
            });
        }

        if (appointment.paymentStatus === 'paid') {
            return res.status(400).json({
                message: 'This appointment is already paid'
            });
        }

        const razorpay = getRazorpay();

        if (razorpay === null) {
            return res.status(500).json({
                message: 'Payment is not configured on the server'
            });
        }

        // Razorpay needs the amount in paise (1 rupee = 100 paise)
        const amountInPaise = Math.round(Number(appointment.price) * 100);

        const order = await razorpay.orders.create({
            amount: amountInPaise,
            currency: 'INR',
            receipt: 'appointment_' + appointment.id
        });

        await Payment.create({
            appointmentId: appointment.id,
            customerId: req.user.id,
            razorpayOrderId: order.id,
            amount: appointment.price,
            currency: 'INR',
            status: 'created'
        });

        return res.status(201).json({
            message: 'Order created successfully',
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
            appointmentId: appointment.id
        });

    } catch (error) {
        console.error('Create order error:', error);

        return res.status(500).json({
            message: 'Failed to create payment order',
            error: error.message
        });
    }
};


// 2. Verify the payment (customer)
// Body: { "razorpay_order_id": "...", "razorpay_payment_id": "...", "razorpay_signature": "..." }
//
// We do NOT trust the frontend saying "payment successful".
// Razorpay signs "order_id|payment_id" with our secret key.
// We calculate the same signature ourselves and compare.
const verifyPayment = async (req, res) => {
    let transaction = null;

    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({
                message: 'razorpay_order_id, razorpay_payment_id and razorpay_signature are required'
            });
        }

        if (!process.env.RAZORPAY_KEY_SECRET) {
            return res.status(500).json({
                message: 'Payment is not configured on the server'
            });
        }

        transaction = await sequelize.transaction();

        const payment = await Payment.findOne({
            where: { razorpayOrderId: razorpay_order_id },
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        if (!payment) {
            await transaction.rollback();

            return res.status(404).json({
                message: 'Payment order not found'
            });
        }

        if (payment.customerId !== req.user.id) {
            await transaction.rollback();

            return res.status(403).json({
                message: 'This payment does not belong to you'
            });
        }

        // Already verified before (for example the button was clicked twice)
        if (payment.status === 'paid') {
            await transaction.rollback();

            return res.status(200).json({
                message: 'Payment was already verified'
            });
        }

        // Calculate the signature ourselves
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(razorpay_order_id + '|' + razorpay_payment_id)
            .digest('hex');

        // Compare safely (timingSafeEqual needs both values to have the same length)
        const expectedBuffer = Buffer.from(expectedSignature);
        const receivedBuffer = Buffer.from(String(razorpay_signature));

        let signatureMatches = false;

        if (expectedBuffer.length === receivedBuffer.length) {
            signatureMatches = crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
        }

        if (!signatureMatches) {
            await transaction.rollback();

            return res.status(400).json({
                message: 'Payment verification failed. Invalid signature'
            });
        }

        const appointment = await Appointment.findByPk(payment.appointmentId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });

        // The signature is valid, so the money really was paid. Save that.
        payment.status = 'paid';
        payment.razorpayPaymentId = razorpay_payment_id;
        payment.razorpaySignature = razorpay_signature;
        await payment.save({ transaction });

        appointment.paymentStatus = 'paid';

        // Rare case: the appointment was cancelled while the customer was paying
        if (appointment.status === 'cancelled') {
            await appointment.save({ transaction });
            await transaction.commit();

            return res.status(409).json({
                message: 'Payment received, but this appointment was already cancelled. Please contact the salon for a refund.'
            });
        }

        // Paid pending appointments become confirmed automatically
        if (appointment.status === 'pending') {
            appointment.status = 'confirmed';
        }

        await appointment.save({ transaction });
        await transaction.commit();

        await sendConfirmationEmail(appointment.id);

        return res.status(200).json({
            message: 'Payment verified successfully',
            appointmentId: appointment.id,
            status: appointment.status,
            paymentStatus: appointment.paymentStatus
        });

    } catch (error) {
        if (transaction && !transaction.finished) {
            await transaction.rollback();
        }

        console.error('Verify payment error:', error);

        return res.status(500).json({
            message: 'Failed to verify payment',
            error: error.message
        });
    }
};

module.exports = {
    createOrder,
    verifyPayment
};
