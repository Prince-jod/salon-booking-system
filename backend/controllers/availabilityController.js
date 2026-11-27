const { Staff, StaffAvailability } = require('../models/associations');
const { isValidTime, timeToMinutes } = require('../utils/timeHelpers');

// 1. Add availability for a staff member (admin)
const addAvailability = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { dayOfWeek, startTime, endTime } = req.body;

        if (dayOfWeek === undefined || !startTime || !endTime) {
            return res.status(400).json({
                message: 'dayOfWeek, startTime and endTime are required'
            });
        }

        if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
            return res.status(400).json({
                message: 'dayOfWeek must be a number from 0 (Sunday) to 6 (Saturday)'
            });
        }

        if (!isValidTime(startTime) || !isValidTime(endTime)) {
            return res.status(400).json({
                message: 'Time must be in HH:MM format, example 09:00'
            });
        }

        const newStart = timeToMinutes(startTime);
        const newEnd = timeToMinutes(endTime);

        if (newEnd <= newStart) {
            return res.status(400).json({
                message: 'endTime must be after startTime'
            });
        }

        const staff = await Staff.findByPk(staffId);

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        // Do not allow two time ranges that overlap on the same day
        const existingSlots = await StaffAvailability.findAll({
            where: {
                staffId: staffId,
                dayOfWeek: dayOfWeek
            }
        });

        for (let i = 0; i < existingSlots.length; i++) {
            const oldStart = timeToMinutes(existingSlots[i].startTime);
            const oldEnd = timeToMinutes(existingSlots[i].endTime);

            if (newStart < oldEnd && newEnd > oldStart) {
                return res.status(409).json({
                    message: 'This time overlaps with existing availability'
                });
            }
        }

        const availability = await StaffAvailability.create({
            staffId,
            dayOfWeek,
            startTime,
            endTime
        });

        return res.status(201).json({
            message: 'Availability added successfully',
            availability
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to add availability',
            error: error.message
        });
    }
};


// 2. Get availability of a staff member (public)
const getAvailability = async (req, res) => {
    try {
        const { staffId } = req.params;

        const staff = await Staff.findByPk(staffId);

        if (!staff) {
            return res.status(404).json({
                message: 'Staff not found'
            });
        }

        const availability = await StaffAvailability.findAll({
            where: { staffId: staffId },
            order: [['dayOfWeek', 'ASC'], ['startTime', 'ASC']]
        });

        return res.status(200).json({
            message: 'Availability fetched successfully',
            count: availability.length,
            availability
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to fetch availability',
            error: error.message
        });
    }
};


// 3. Delete one availability row (admin)
const deleteAvailability = async (req, res) => {
    try {
        const { staffId, availabilityId } = req.params;

        const availability = await StaffAvailability.findOne({
            where: {
                id: availabilityId,
                staffId: staffId
            }
        });

        if (!availability) {
            return res.status(404).json({
                message: 'Availability not found'
            });
        }

        await availability.destroy();

        return res.status(200).json({
            message: 'Availability deleted successfully'
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Failed to delete availability',
            error: error.message
        });
    }
};

module.exports = {
    addAvailability,
    getAvailability,
    deleteAvailability
};
