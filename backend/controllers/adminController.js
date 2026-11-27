const { User, Staff, Service, Appointment } = require('../models/associations');
const { formatDate } = require('../utils/timeHelpers');

// 1. Dashboard numbers
const getDashboard = async (req, res) => {
    try {
        const totalCustomers = await User.count({ where: { role: 'customer' } });
        const totalStaff = await Staff.count();
        const totalServices = await Service.count({ where: { isActive: true } });

        const totalAppointments = await Appointment.count();
        const pendingAppointments = await Appointment.count({ where: { status: 'pending' } });
        const confirmedAppointments = await Appointment.count({ where: { status: 'confirmed' } });
        const completedAppointments = await Appointment.count({ where: { status: 'completed' } });
        const cancelledAppointments = await Appointment.count({ where: { status: 'cancelled' } });

        // Revenue = price of appointments that are paid and not cancelled
        let totalRevenue = await Appointment.sum('price', {
            where: {
                paymentStatus: 'paid',
                status: ['confirmed', 'completed']
            }
        });

        if (!totalRevenue) {
            totalRevenue = 0;
        }

        return res.status(200).json({
            message: 'Dashboard fetched successfully',
            dashboard: {
                totalCustomers,
                totalStaff,
                totalServices,
                totalAppointments,
                pendingAppointments,
                confirmedAppointments,
                completedAppointments,
                cancelledAppointments,
                totalRevenue: Number(totalRevenue)
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch dashboard',
            error: error.message
        });
    }
};


// 2. Revenue statistics
// Revenue = paid appointments that are confirmed or completed.
// Months are based on the appointment date.
const getRevenue = async (req, res) => {
    try {
        const paidAppointments = await Appointment.findAll({
            where: {
                paymentStatus: 'paid',
                status: ['confirmed', 'completed']
            },
            include: [{
                model: Service,
                as: 'service',
                attributes: ['id', 'name']
            }]
        });

        // The current month, like "2026-11"
        const today = new Date();
        const thisMonthKey = formatDate(today).substring(0, 7);

        // Prepare the last 6 months with 0 revenue
        const monthlyRevenue = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const key = formatDate(date).substring(0, 7);

            monthlyRevenue.push({ month: key, revenue: 0 });
        }

        let totalRevenue = 0;
        let thisMonthRevenue = 0;
        const serviceTotals = {};

        for (let i = 0; i < paidAppointments.length; i++) {
            const appointment = paidAppointments[i];
            const price = Number(appointment.price);
            const monthKey = String(appointment.appointmentDate).substring(0, 7);

            totalRevenue = totalRevenue + price;

            if (monthKey === thisMonthKey) {
                thisMonthRevenue = thisMonthRevenue + price;
            }

            for (let j = 0; j < monthlyRevenue.length; j++) {
                if (monthlyRevenue[j].month === monthKey) {
                    monthlyRevenue[j].revenue = monthlyRevenue[j].revenue + price;
                }
            }

            const serviceName = appointment.service.name;

            if (!serviceTotals[serviceName]) {
                serviceTotals[serviceName] = { serviceName: serviceName, revenue: 0, appointments: 0 };
            }

            serviceTotals[serviceName].revenue = serviceTotals[serviceName].revenue + price;
            serviceTotals[serviceName].appointments = serviceTotals[serviceName].appointments + 1;
        }

        const revenueByService = Object.values(serviceTotals);
        revenueByService.sort((a, b) => b.revenue - a.revenue);

        return res.status(200).json({
            message: 'Revenue fetched successfully',
            revenue: {
                totalRevenue,
                thisMonthRevenue,
                paidAppointments: paidAppointments.length,
                monthlyRevenue,
                revenueByService
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch revenue',
            error: error.message
        });
    }
};


// 3. List all customers (never includes passwords)
const getCustomers = async (req, res) => {
    try {
        const customers = await User.findAll({
            where: { role: 'customer' },
            attributes: ['id', 'name', 'email', 'phone', 'createdAt'],
            order: [['createdAt', 'DESC']]
        });

        const result = [];

        for (let i = 0; i < customers.length; i++) {
            const totalAppointments = await Appointment.count({
                where: { customerId: customers[i].id }
            });

            result.push({
                id: customers[i].id,
                name: customers[i].name,
                email: customers[i].email,
                phone: customers[i].phone,
                createdAt: customers[i].createdAt,
                totalAppointments: totalAppointments
            });
        }

        return res.status(200).json({
            message: 'Customers fetched successfully',
            count: result.length,
            customers: result
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch customers',
            error: error.message
        });
    }
};


// 4. List ALL staff, including deactivated ones (admin panel)
const getAllStaffForAdmin = async (req, res) => {
    try {
        const staff = await Staff.findAll({
            include: [
                {
                    model: User,
                    attributes: ['id', 'name', 'email', 'phone']
                },
                {
                    model: Service,
                    as: 'services',
                    attributes: ['id', 'name'],
                    through: { attributes: [] }
                }
            ],
            order: [['id', 'ASC']]
        });

        return res.status(200).json({
            message: 'Staff fetched successfully',
            count: staff.length,
            staff
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch staff',
            error: error.message
        });
    }
};

module.exports = {
    getDashboard,
    getRevenue,
    getCustomers,
    getAllStaffForAdmin
};
