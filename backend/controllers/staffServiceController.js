const { User, Staff, Service } = require('../models/associations');

// 1. Assign service to staff
const assignService = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { serviceId } = req.body;

        if (!serviceId) {
            return res.status(400).json({
                message: 'Service ID is required'
            });
        }

        const staff = await Staff.findByPk(staffId);
        const service = await Service.findByPk(serviceId);

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        if (!service || !service.isActive) {
            return res.status(404).json({
                message: 'Active service not found'
            });
        }

        if (!staff.isAvailable) {
            return res.status(400).json({
                message: 'Staff member is unavailable'
            });
        }

        const existing = await staff.hasService(service);

        if (existing) {
            return res.status(409).json({
                message: 'Service already assigned'
            });
        }

        await staff.addService(service);

        return res.status(201).json({
            message: 'Service assigned successfully'
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to assign service',
            error: error.message
        });
    }
};


// 2. Get services assigned to staff
const getStaffServices = async (req, res) => {
    try {
        const { staffId } = req.params;

        const staff = await Staff.findByPk(staffId);

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        const services = await staff.getServices({
            where: {
                isActive: true
            }
        });

        return res.status(200).json({
            message: 'Staff services fetched successfully',
            count: services.length,
            services
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch services',
            error: error.message
        });
    }
};


// 3. Remove service assignment
const removeService = async (req, res) => {
    try {
        const { staffId, serviceId } = req.params;

        const staff = await Staff.findByPk(staffId);
        const service = await Service.findByPk(serviceId);

        if (!staff || !service) {
            return res.status(404).json({
                message: 'Staff or service not found'
            });
        }

        const existing = await staff.hasService(service);

        if (!existing) {
            return res.status(404).json({
                message: 'Service assignment not found'
            });
        }

        await staff.removeService(service);

        return res.status(200).json({
            message: 'Service removed from staff successfully'
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to remove service',
            error: error.message
        });
    }
};


// 4. Get staff members who provide a service
// Used on the booking page: customer picks a service, then sees these staff
const getServiceStaff = async (req, res) => {
    try {
        const { serviceId } = req.params;

        const service = await Service.findByPk(serviceId);

        if (!service || !service.isActive) {
            return res.status(404).json({
                message: 'Service not found'
            });
        }

        const staff = await service.getStaffMembers({
            where: {
                isAvailable: true
            },
            include: [{
                model: User,
                attributes: ['id', 'name']
            }],
            joinTableAttributes: []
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
    assignService,
    getStaffServices,
    removeService,
    getServiceStaff
};