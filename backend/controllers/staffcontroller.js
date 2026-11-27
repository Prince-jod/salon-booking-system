const bcrypt = require('bcrypt');

const { User, Staff, Service } = require('../models/associations');
const { sequelize } = require('../config/db');

// 1. Create Staff
const createStaff = async (req, res) => {
    const transaction = await sequelize.transaction();

    try {
        const {
            name,
            email,
            password,
            phone,
            specialization,
            experience,
            bio
        } = req.body;

        if (!name || !email || !password || !specialization) {
            await transaction.rollback();

            return res.status(400).json({
                message: 'Required fields are missing'
            });
        }

        if (password.length < 6) {
            await transaction.rollback();

            return res.status(400).json({
                message: 'Password must be at least 6 characters'
            });
        }

        const cleanEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            where: { email: cleanEmail },
            transaction
        });

        if (existingUser) {
            await transaction.rollback();

            return res.status(409).json({
                message: 'Email already exists'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email: cleanEmail,
            password: hashedPassword,
            phone,
            role: 'staff'
        }, { transaction });

        const staff = await Staff.create({
            userId: user.id,
            specialization,
            experience: experience || 0,
            bio
        }, { transaction });

        await transaction.commit();

        return res.status(201).json({
            message: 'Staff created successfully',
            staff: {
                id: staff.id,
                name: user.name,
                email: user.email,
                specialization: staff.specialization,
                experience: staff.experience,
                bio: staff.bio
            }
        });

    } catch (error) {
        if (!transaction.finished) {
            await transaction.rollback();
        }

        return res.status(500).json({
            message: 'Failed to create staff',
            error: error.message
        });
    }
};


// 2. Get All Staff
const getAllStaff = async (req, res) => {
    try {
        const staff = await Staff.findAll({
            where: {
                isAvailable: true
            },
            include: [
                {
                    model: User,
                    attributes: ['id', 'name']
                },
                {
                    model: Service,
                    as: 'services',
                    attributes: ['id', 'name'],
                    where: { isActive: true },
                    required: false,
                    through: { attributes: [] }
                }
            ]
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


// 3. Get Staff By ID
const getStaffById = async (req, res) => {
    try {
        const { id } = req.params;

        const staff = await Staff.findByPk(id, {
            include: [
                {
                    model: User,
                    attributes: ['id', 'name']
                },
                {
                    model: Service,
                    as: 'services',
                    attributes: ['id', 'name'],
                    where: { isActive: true },
                    required: false,
                    through: { attributes: [] }
                }
            ]
        });

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        return res.status(200).json({
            message: 'Staff fetched successfully',
            staff
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch staff',
            error: error.message
        });
    }
};


// 4. Update Staff
const updateStaff = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            specialization,
            experience,
            bio,
            isAvailable
        } = req.body;

        const staff = await Staff.findByPk(id, {
            include: [{
                model: User
            }]
        });

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        // Validate first, save after
        if (experience !== undefined) {
            if (!Number.isInteger(experience) || experience < 0) {
                return res.status(400).json({
                    message: 'Experience must be a non-negative integer'
                });
            }
        }

        if (isAvailable !== undefined) {
            if (typeof isAvailable !== 'boolean') {
                return res.status(400).json({
                    message: 'isAvailable must be boolean'
                });
            }
        }

        if (name !== undefined) {
            staff.User.name = name;
            await staff.User.save();
        }

        if (specialization !== undefined) {
            staff.specialization = specialization;
        }

        if (experience !== undefined) {
            staff.experience = experience;
        }

        if (bio !== undefined) {
            staff.bio = bio;
        }

        if (isAvailable !== undefined) {
            staff.isAvailable = isAvailable;
        }

        await staff.save();

        // Send only safe fields. Never send the whole User object,
        // because it contains the password hash.
        return res.status(200).json({
            message: 'Staff updated successfully',
            staff: {
                id: staff.id,
                name: staff.User.name,
                email: staff.User.email,
                specialization: staff.specialization,
                experience: staff.experience,
                bio: staff.bio,
                isAvailable: staff.isAvailable
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to update staff',
            error: error.message
        });
    }
};


// 5. Delete Staff (Soft Delete)
const deleteStaff = async (req, res) => {
    try {
        const { id } = req.params;

        const staff = await Staff.findByPk(id);

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        staff.isAvailable = false;

        await staff.save();

        return res.status(200).json({
            message: 'Staff deactivated successfully'
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to deactivate staff',
            error: error.message
        });
    }
};


module.exports = {
    createStaff,
    getAllStaff,
    getStaffById,
    updateStaff,
    deleteStaff
};