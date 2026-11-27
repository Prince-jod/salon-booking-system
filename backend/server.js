require('dotenv').config();

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const {
    User,
    Staff,
    Service,
    StaffService,
    StaffAvailability,
    Appointment,
    Payment,
    Review,
} = require('./models/associations');

const serviceRoutes = require('./routes/serviceRoutes');
const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');
const staffRoutes = require('./routes/staffRoutes');
const staffServiceRoutes = require('./routes/staffServiceRoutes');
const availabilityRoutes = require('./routes/availabilityRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes');

const swaggerDocument = require('./docs/swagger');
const { connectDB } = require('./config/db');
const { startScheduledJobs } = require('./jobs/scheduledJobs');

const app = express();

// CLIENT_URL is the address of the React app (example: https://my-salon.vercel.app).
// If it is not set, any website can call the API (fine for development).
if (process.env.CLIENT_URL) {
    app.use(cors({ origin: process.env.CLIENT_URL }));
} else {
    app.use(cors());
}

app.use(express.json());

const PORT = process.env.PORT || 4000;

app.get('/', (req, res) => {
    res.status(200).json({
        message: "api working"
    });
});

// API documentation: http://localhost:4000/api-docs
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/staff', staffServiceRoutes);
app.use('/api/staff', availabilityRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);

// Any other URL
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

const startServer = async () => {
    console.log("STEP 1: Starting application");

    try {
        console.log("STEP 2: Connecting database");
        await connectDB();

        console.log("STEP 3: Creating tables");

        // Order matters: a table must exist before another table points to it.
        // We use plain sync() (no alter:true). alter:true adds a duplicate
        // unique index on every restart until MySQL hits its key limit.
        await User.sync();
        await Staff.sync();
        await Service.sync();
        await StaffService.sync();
        await StaffAvailability.sync();
        await Appointment.sync();
        await Payment.sync();
        await Review.sync();
        console.log("All tables ready");

        console.log("STEP 4: Starting scheduled jobs");
        startScheduledJobs();

        console.log("STEP 5: Starting Express server");

        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        server.on('error', (error) => {
            console.error("LISTEN ERROR:", error);
        });

    } catch (error) {
        console.error("STARTUP ERROR:", error);
    }
};

startServer();
