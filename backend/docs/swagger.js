// Swagger (OpenAPI 3) documentation.
// Open http://localhost:4000/api-docs in the browser to see it.
// To call protected APIs: click "Authorize" and paste the token you got from /auth/login.

// ----- small helpers so we do not repeat the same text everywhere -----

// A request body made of simple fields
const body = (properties, required) => {
    const schema = {
        type: 'object',
        properties: properties
    };

    // OpenAPI does not allow an empty "required" list
    if (required && required.length > 0) {
        schema.required = required;
    }

    return {
        required: true,
        content: {
            'application/json': {
                schema: schema
            }
        }
    };
};

// A path parameter such as /services/{id}
const pathParam = (name) => {
    return { name: name, in: 'path', required: true, schema: { type: 'integer' } };
};

// A query parameter such as ?date=2026-11-20
const queryParam = (name, description) => {
    return { name: name, in: 'query', required: false, description: description, schema: { type: 'string' } };
};

// Responses that many APIs share
const ok = { description: 'Success' };
const created = { description: 'Created' };
const badRequest = { description: 'Invalid input' };
const unauthorized = { description: 'Token missing or invalid' };
const forbidden = { description: 'Not allowed for this role' };
const notFound = { description: 'Not found' };
const conflict = { description: 'Conflict (for example duplicate or time already booked)' };

// Marks an API as "needs login"
const needsToken = [{ bearerAuth: [] }];

const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'Salon Appointment Booking API',
        version: '1.0.0',
        description: 'REST API for a salon appointment booking system (Node.js, Express, MySQL, Sequelize).'
    },
    servers: [{ url: '/api' }],
    tags: [
        { name: 'Auth' },
        { name: 'Users' },
        { name: 'Services' },
        { name: 'Staff' },
        { name: 'Availability' },
        { name: 'Appointments' },
        { name: 'Payments' },
        { name: 'Reviews' },
        { name: 'Admin' }
    ],
    components: {
        securitySchemes: {
            bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
        }
    },
    paths: {

        // ================= AUTH =================
        '/auth/register': {
            post: {
                tags: ['Auth'],
                summary: 'Register a new customer',
                requestBody: body({
                    name: { type: 'string', example: 'Priya Sharma' },
                    email: { type: 'string', example: 'priya@example.com' },
                    password: { type: 'string', example: '123456' },
                    phone: { type: 'string', example: '9876543210' }
                }, ['name', 'email', 'password']),
                responses: { 201: created, 400: badRequest, 409: conflict }
            }
        },
        '/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Login and get a JWT token',
                requestBody: body({
                    email: { type: 'string', example: 'priya@example.com' },
                    password: { type: 'string', example: '123456' }
                }, ['email', 'password']),
                responses: { 200: ok, 400: badRequest, 401: unauthorized }
            }
        },
        '/auth/me': {
            get: {
                tags: ['Auth'],
                summary: 'Check the token (returns id and role)',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized }
            }
        },

        // ================= USERS =================
        '/users/profile': {
            get: {
                tags: ['Users'],
                summary: 'Get my profile',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized }
            },
            put: {
                tags: ['Users'],
                summary: 'Update my name and phone',
                security: needsToken,
                requestBody: body({
                    name: { type: 'string' },
                    phone: { type: 'string' }
                }),
                responses: { 200: ok, 401: unauthorized }
            }
        },

        // ================= SERVICES =================
        '/services': {
            get: {
                tags: ['Services'],
                summary: 'Get all active services',
                responses: { 200: ok }
            },
            post: {
                tags: ['Services'],
                summary: 'Create a service (admin)',
                security: needsToken,
                requestBody: body({
                    name: { type: 'string', example: 'Haircut' },
                    description: { type: 'string', example: 'Wash and cut' },
                    price: { type: 'number', example: 500 },
                    duration: { type: 'integer', description: 'Minutes', example: 45 }
                }, ['name', 'price', 'duration']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden }
            }
        },
        '/services/{id}': {
            get: {
                tags: ['Services'],
                summary: 'Get one service',
                parameters: [pathParam('id')],
                responses: { 200: ok, 404: notFound }
            },
            put: {
                tags: ['Services'],
                summary: 'Update a service (admin)',
                security: needsToken,
                parameters: [pathParam('id')],
                requestBody: body({
                    name: { type: 'string' },
                    description: { type: 'string' },
                    price: { type: 'number' },
                    duration: { type: 'integer' },
                    isActive: { type: 'boolean' }
                }),
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            },
            delete: {
                tags: ['Services'],
                summary: 'Deactivate a service (admin, soft delete)',
                security: needsToken,
                parameters: [pathParam('id')],
                responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/services/{serviceId}/staff': {
            get: {
                tags: ['Services'],
                summary: 'Get staff who provide this service',
                parameters: [pathParam('serviceId')],
                responses: { 200: ok, 404: notFound }
            }
        },

        // ================= STAFF =================
        '/staff': {
            get: {
                tags: ['Staff'],
                summary: 'Get all available staff with their services',
                responses: { 200: ok }
            },
            post: {
                tags: ['Staff'],
                summary: 'Create a staff member (admin)',
                security: needsToken,
                requestBody: body({
                    name: { type: 'string', example: 'Riya' },
                    email: { type: 'string', example: 'riya@salon.com' },
                    password: { type: 'string', example: '123456' },
                    phone: { type: 'string' },
                    specialization: { type: 'string', example: 'Hair stylist' },
                    experience: { type: 'integer', example: 3 },
                    bio: { type: 'string' }
                }, ['name', 'email', 'password', 'specialization']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden, 409: conflict }
            }
        },
        '/staff/{id}': {
            get: {
                tags: ['Staff'],
                summary: 'Get one staff member',
                parameters: [pathParam('id')],
                responses: { 200: ok, 404: notFound }
            },
            put: {
                tags: ['Staff'],
                summary: 'Update a staff member (admin)',
                security: needsToken,
                parameters: [pathParam('id')],
                requestBody: body({
                    name: { type: 'string' },
                    specialization: { type: 'string' },
                    experience: { type: 'integer' },
                    bio: { type: 'string' },
                    isAvailable: { type: 'boolean' }
                }),
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            },
            delete: {
                tags: ['Staff'],
                summary: 'Deactivate a staff member (admin, soft delete)',
                security: needsToken,
                parameters: [pathParam('id')],
                responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/staff/{staffId}/services': {
            get: {
                tags: ['Staff'],
                summary: 'Get services assigned to a staff member',
                parameters: [pathParam('staffId')],
                responses: { 200: ok, 404: notFound }
            },
            post: {
                tags: ['Staff'],
                summary: 'Assign a service to a staff member (admin)',
                security: needsToken,
                parameters: [pathParam('staffId')],
                requestBody: body({ serviceId: { type: 'integer', example: 1 } }, ['serviceId']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound, 409: conflict }
            }
        },
        '/staff/{staffId}/services/{serviceId}': {
            delete: {
                tags: ['Staff'],
                summary: 'Remove a service from a staff member (admin)',
                security: needsToken,
                parameters: [pathParam('staffId'), pathParam('serviceId')],
                responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },

        // ================= AVAILABILITY =================
        '/staff/{staffId}/availability': {
            get: {
                tags: ['Availability'],
                summary: 'Get weekly working hours of a staff member',
                parameters: [pathParam('staffId')],
                responses: { 200: ok, 404: notFound }
            },
            post: {
                tags: ['Availability'],
                summary: 'Add working hours (admin). dayOfWeek: 0 = Sunday ... 6 = Saturday',
                security: needsToken,
                parameters: [pathParam('staffId')],
                requestBody: body({
                    dayOfWeek: { type: 'integer', example: 3 },
                    startTime: { type: 'string', example: '10:00' },
                    endTime: { type: 'string', example: '18:00' }
                }, ['dayOfWeek', 'startTime', 'endTime']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound, 409: conflict }
            }
        },
        '/staff/{staffId}/availability/{availabilityId}': {
            delete: {
                tags: ['Availability'],
                summary: 'Delete one working-hours row (admin)',
                security: needsToken,
                parameters: [pathParam('staffId'), pathParam('availabilityId')],
                responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },

        // ================= APPOINTMENTS =================
        '/appointments/slots': {
            get: {
                tags: ['Appointments'],
                summary: 'Get free time slots for a staff member, service and date',
                parameters: [
                    { name: 'staffId', in: 'query', required: true, schema: { type: 'integer' } },
                    { name: 'serviceId', in: 'query', required: true, schema: { type: 'integer' } },
                    { name: 'date', in: 'query', required: true, description: 'YYYY-MM-DD', schema: { type: 'string' } }
                ],
                responses: { 200: ok, 400: badRequest, 404: notFound }
            }
        },
        '/appointments': {
            post: {
                tags: ['Appointments'],
                summary: 'Book an appointment (customer)',
                security: needsToken,
                requestBody: body({
                    staffId: { type: 'integer', example: 1 },
                    serviceId: { type: 'integer', example: 1 },
                    appointmentDate: { type: 'string', example: '2026-11-25' },
                    startTime: { type: 'string', example: '10:00' },
                    notes: { type: 'string' }
                }, ['staffId', 'serviceId', 'appointmentDate', 'startTime']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound, 409: conflict }
            },
            get: {
                tags: ['Appointments'],
                summary: 'Get all appointments (admin)',
                security: needsToken,
                parameters: [
                    queryParam('status', 'pending, confirmed, cancelled or completed'),
                    queryParam('date', 'YYYY-MM-DD'),
                    queryParam('staffId', 'Staff id')
                ],
                responses: { 200: ok, 401: unauthorized, 403: forbidden }
            }
        },
        '/appointments/my': {
            get: {
                tags: ['Appointments'],
                summary: 'Get my appointments',
                security: needsToken,
                parameters: [queryParam('status', 'pending, confirmed, cancelled or completed')],
                responses: { 200: ok, 401: unauthorized }
            }
        },
        '/appointments/{id}': {
            get: {
                tags: ['Appointments'],
                summary: 'Get one appointment (admin, owner customer or assigned staff)',
                security: needsToken,
                parameters: [pathParam('id')],
                responses: { 200: ok, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/appointments/{id}/confirm': {
            put: {
                tags: ['Appointments'],
                summary: 'Confirm a pending appointment (admin)',
                security: needsToken,
                parameters: [pathParam('id')],
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/appointments/{id}/complete': {
            put: {
                tags: ['Appointments'],
                summary: 'Mark a confirmed appointment as completed (admin)',
                security: needsToken,
                parameters: [pathParam('id')],
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/appointments/{id}/cancel': {
            put: {
                tags: ['Appointments'],
                summary: 'Cancel an appointment (admin or the customer who booked it)',
                security: needsToken,
                parameters: [pathParam('id')],
                requestBody: body({ reason: { type: 'string', example: 'Change of plans' } }),
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/appointments/{id}/reschedule': {
            put: {
                tags: ['Appointments'],
                summary: 'Move an appointment to a new date and time (admin or owner)',
                security: needsToken,
                parameters: [pathParam('id')],
                requestBody: body({
                    appointmentDate: { type: 'string', example: '2026-11-26' },
                    startTime: { type: 'string', example: '11:00' }
                }, ['appointmentDate', 'startTime']),
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound, 409: conflict }
            }
        },

        // ================= PAYMENTS =================
        '/payments/create-order': {
            post: {
                tags: ['Payments'],
                summary: 'Create a Razorpay order for my pending appointment',
                security: needsToken,
                requestBody: body({ appointmentId: { type: 'integer', example: 1 } }, ['appointmentId']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },
        '/payments/verify': {
            post: {
                tags: ['Payments'],
                summary: 'Verify the Razorpay signature and mark the appointment paid',
                security: needsToken,
                requestBody: body({
                    razorpay_order_id: { type: 'string' },
                    razorpay_payment_id: { type: 'string' },
                    razorpay_signature: { type: 'string' }
                }, ['razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature']),
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound, 409: conflict }
            }
        },

        // ================= REVIEWS =================
        '/reviews': {
            get: {
                tags: ['Reviews'],
                summary: 'Get all reviews with the average rating',
                parameters: [queryParam('staffId', 'Staff id'), queryParam('serviceId', 'Service id')],
                responses: { 200: ok }
            },
            post: {
                tags: ['Reviews'],
                summary: 'Review a completed appointment (customer)',
                security: needsToken,
                requestBody: body({
                    appointmentId: { type: 'integer', example: 1 },
                    rating: { type: 'integer', description: '1 to 5', example: 5 },
                    comment: { type: 'string', example: 'Great haircut!' }
                }, ['appointmentId', 'rating']),
                responses: { 201: created, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound, 409: conflict }
            }
        },
        '/reviews/my': {
            get: {
                tags: ['Reviews'],
                summary: 'Get my reviews',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized }
            }
        },
        '/reviews/{id}/reply': {
            put: {
                tags: ['Reviews'],
                summary: 'Reply to a review (admin, or the staff member reviewed)',
                security: needsToken,
                parameters: [pathParam('id')],
                requestBody: body({ reply: { type: 'string', example: 'Thank you!' } }, ['reply']),
                responses: { 200: ok, 400: badRequest, 401: unauthorized, 403: forbidden, 404: notFound }
            }
        },

        // ================= ADMIN =================
        '/admin/dashboard': {
            get: {
                tags: ['Admin'],
                summary: 'Dashboard counts and total revenue (admin)',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized, 403: forbidden }
            }
        },
        '/admin/revenue': {
            get: {
                tags: ['Admin'],
                summary: 'Revenue statistics: total, this month, last 6 months, by service (admin)',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized, 403: forbidden }
            }
        },
        '/admin/customers': {
            get: {
                tags: ['Admin'],
                summary: 'List all customers (admin)',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized, 403: forbidden }
            }
        },
        '/admin/staff': {
            get: {
                tags: ['Admin'],
                summary: 'List all staff including deactivated ones (admin)',
                security: needsToken,
                responses: { 200: ok, 401: unauthorized, 403: forbidden }
            }
        }
    }
};

module.exports = swaggerDocument;
