const User = require('./User');
const Staff = require('./Staff');
const Service = require('./service');
const StaffService = require('./StaffService');
const StaffAvailability = require('./Availability');
const Appointment = require('./Appointment');
const Payment = require('./Payment');
const Review = require('./Review');

// 1. User - Staff (One-to-One)
User.hasOne(Staff, {
    foreignKey: 'userId',
    onDelete: 'CASCADE'
});

Staff.belongsTo(User, {
    foreignKey: 'userId'
});

// 2. Staff - Service (Many-to-Many)
Staff.belongsToMany(Service, {
    through: StaffService,
    foreignKey: 'staffId',
    otherKey: 'serviceId',
    as: 'services'
});

Service.belongsToMany(Staff, {
    through: StaffService,
    foreignKey: 'serviceId',
    otherKey: 'staffId',
    as: 'staffMembers'
});

// 3. Staff - StaffAvailability (One-to-Many)
Staff.hasMany(StaffAvailability, {
    foreignKey: 'staffId',
    onDelete: 'CASCADE',
    as: 'availability'
});

StaffAvailability.belongsTo(Staff, {
    foreignKey: 'staffId'
});

// 4. User (customer) - Appointment (One-to-Many)
// RESTRICT = a user who has appointments cannot be deleted.
// This keeps the appointment history safe.
User.hasMany(Appointment, {
    foreignKey: 'customerId',
    onDelete: 'RESTRICT',
    as: 'appointments'
});

Appointment.belongsTo(User, {
    foreignKey: 'customerId',
    as: 'customer'
});

// 5. Staff - Appointment (One-to-Many)
Staff.hasMany(Appointment, {
    foreignKey: 'staffId',
    onDelete: 'RESTRICT',
    as: 'appointments'
});

Appointment.belongsTo(Staff, {
    foreignKey: 'staffId',
    as: 'staff'
});

// 6. Service - Appointment (One-to-Many)
Service.hasMany(Appointment, {
    foreignKey: 'serviceId',
    onDelete: 'RESTRICT',
    as: 'appointments'
});

Appointment.belongsTo(Service, {
    foreignKey: 'serviceId',
    as: 'service'
});

// 7. Appointment - Payment (One-to-Many)
Appointment.hasMany(Payment, {
    foreignKey: 'appointmentId',
    onDelete: 'RESTRICT',
    as: 'payments'
});

Payment.belongsTo(Appointment, {
    foreignKey: 'appointmentId',
    as: 'appointment'
});

User.hasMany(Payment, {
    foreignKey: 'customerId',
    onDelete: 'RESTRICT'
});

Payment.belongsTo(User, {
    foreignKey: 'customerId',
    as: 'customer'
});

// 8. Appointment - Review (One-to-One)
Appointment.hasOne(Review, {
    foreignKey: 'appointmentId',
    onDelete: 'RESTRICT',
    as: 'review'
});

Review.belongsTo(Appointment, {
    foreignKey: 'appointmentId',
    as: 'appointment'
});

// 9. Review belongs to customer, staff and service
User.hasMany(Review, {
    foreignKey: 'customerId',
    onDelete: 'RESTRICT'
});

Review.belongsTo(User, {
    foreignKey: 'customerId',
    as: 'customer'
});

Staff.hasMany(Review, {
    foreignKey: 'staffId',
    onDelete: 'RESTRICT',
    as: 'reviews'
});

Review.belongsTo(Staff, {
    foreignKey: 'staffId',
    as: 'staff'
});

Service.hasMany(Review, {
    foreignKey: 'serviceId',
    onDelete: 'RESTRICT'
});

Review.belongsTo(Service, {
    foreignKey: 'serviceId',
    as: 'service'
});

module.exports = {
    User,
    Staff,
    Service,
    StaffService,
    StaffAvailability,
    Appointment,
    Payment,
    Review
};
