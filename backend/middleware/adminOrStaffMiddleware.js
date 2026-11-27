// Allows only admin and staff users.
// Must be used after authMiddleware.
const adminOrStaffMiddleware = (req, res, next) => {

    if (req.user.role !== 'admin' && req.user.role !== 'staff') {
        return res.status(403).json({
            message: "Access denied. Admin or staff only"
        });
    }

    next();
};

module.exports = adminOrStaffMiddleware;
