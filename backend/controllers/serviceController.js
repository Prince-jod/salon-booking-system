const Service = require('../models/service');

// 1. Get all active services
const getAllServices = async (req, res) => {
    try {
        const services = await Service.findAll({
            where: {
                isActive: true
            }
        });

        res.status(200).json({
            message: "Services fetched successfully",
            count: services.length,
            services
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// 2. Get service by ID
const getServiceById = async (req, res) => {
    try {
        const { id } = req.params;

        const service = await Service.findByPk(id);

        if (!service || !service.isActive) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        res.status(200).json({
            message: "Service fetched successfully",
            service
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// 3. Create new service
const createService = async (req, res) => {
    try {
        const { name, description, price, duration } = req.body;

        if (!name || price === undefined || duration === undefined) {
            return res.status(400).json({
                message: "Name, price and duration are required"
            });
        }

        if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
            return res.status(400).json({
                message: "Price must be a positive number"
            });
        }

        if (!Number.isInteger(Number(duration)) || Number(duration) <= 0) {
            return res.status(400).json({
                message: "Duration must be a positive integer"
            });
        }

        const service = await Service.create({
            name,
            description,
            price,
            duration
        });

        res.status(201).json({
            message: "Service created successfully",
            service
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// 4. Update service
const updateService = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, price, duration, isActive } = req.body;

        const service = await Service.findByPk(id);

        if (!service) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        if (price !== undefined &&
            (!Number.isFinite(Number(price)) || Number(price) <= 0)) {
            return res.status(400).json({
                message: "Price must be a positive number"
            });
        }

        if (duration !== undefined &&
            (!Number.isInteger(Number(duration)) || Number(duration) <= 0)) {
            return res.status(400).json({
                message: "Duration must be a positive integer"
            });
        }

        if (name !== undefined) service.name = name;
        if (description !== undefined) service.description = description;
        if (price !== undefined) service.price = price;
        if (duration !== undefined) service.duration = duration;
        if (isActive !== undefined) service.isActive = isActive;

        await service.save();

        res.status(200).json({
            message: "Service updated successfully",
            service
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// 5. Delete service (soft delete)
const deleteService = async (req, res) => {
    try {
        const { id } = req.params;

        const service = await Service.findByPk(id);

        if (!service) {
            return res.status(404).json({
                message: "Service not found"
            });
        }

        service.isActive = false;
        await service.save();

        res.status(200).json({
            message: "Service deactivated successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


module.exports = {
    getAllServices,
    getServiceById,
    createService,
    updateService,
    deleteService
};