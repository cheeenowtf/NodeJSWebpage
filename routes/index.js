const express = require('express');
const router = express.Router();

// NOTE: For demo purposes, this is a hardcoded admin user list.
// In a real project you would use a database + hashed passwords.
const ADMIN_USERS = [
    { username: 'admin', password: 'password' }
];

function ensureAdmin(req, res, next) {
    if (req.session && req.session.isAdmin) {
        return next();
    }
    res.redirect('/admin/login');
}

module.exports = (busData) => {
    
    // Home Page
    router.get('/', (req, res) => {
        res.render('pages/index', { 
            title: 'TransitEye | Home', 
            routes: busData.popularRoutes 
        });
    });

    // About Page
    router.get('/about', (req, res) => {
        res.render('pages/about', {
            title: 'About us'
        });
    });

    // Admin Login
    router.get('/admin/login', (req, res) => {
        if (req.session && req.session.isAdmin) {
            return res.redirect('/dashboard');
        }

        res.render('pages/login', {
            title: 'Admin sign in',
            error: req.query.error
        });
    });

    router.post('/admin/login', (req, res) => {
        const { username, password } = req.body;
        const match = ADMIN_USERS.find(u => u.username === username && u.password === password);

        if (!match) {
            return res.redirect('/admin/login?error=Invalid+credentials');
        }

        req.session.isAdmin = true;
        res.redirect('/dashboard');
    });

    router.get('/admin/logout', (req, res) => {
        req.session.destroy(() => {
            res.redirect('/');
        });
    });

    // Dashboard (admin-only)
    router.get('/dashboard', ensureAdmin, (req, res) => {
        const total = busData.bookings.length;
        const confirmed = busData.bookings.filter(b => b.status === 'Confirmed').length;
        const pending = busData.bookings.filter(b => b.status !== 'Confirmed').length;
        const refundRequests = busData.bookings.filter(b => b.refundRequested).length;
        const refunded = busData.bookings.filter(b => b.refundStatus === 'Refunded').length;

        const now = new Date();
        const currentYear = now.getFullYear();

        // Monthly breakdown for current year (Jan–Dec)
        const monthlyLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyCounts = Array(12).fill(0);

        // Annual breakdown for last 3 years (including current)
        const years = [currentYear - 2, currentYear - 1, currentYear];
        const annualCounts = years.map(() => 0);

        busData.bookings.forEach(booking => {
            const [yearStr, monthStr] = (booking.date || '').split('-');
            const year = Number(yearStr);
            const month = Number(monthStr);
            if (!Number.isFinite(year) || !Number.isFinite(month)) return;

            if (year === currentYear && month >= 1 && month <= 12) {
                monthlyCounts[month - 1] += 1;
            }

            const yearIndex = years.indexOf(year);
            if (yearIndex !== -1) {
                annualCounts[yearIndex] += 1;
            }
        });

        const metrics = {
            total,
            confirmed,
            pending,
            refundRequests,
            refunded,
            monthlyLabels,
            monthlyCounts,
            annualLabels: years.map(String),
            annualCounts
        };

        res.render('pages/dashboard', { 
            title: 'Admin Dashboard', 
            bookings: busData.bookings,
            metrics
        });
    });

    // Manage redirects to dashboard (header uses /manage)
    router.get('/manage', ensureAdmin, (req, res) => {
        res.redirect('/dashboard');
    });

    // Admin: remove booking
    router.post('/admin/bookings/:id/delete', ensureAdmin, (req, res) => {
        const bookingId = req.params.id;
        busData.bookings = busData.bookings.filter(b => b.id !== bookingId);
        res.redirect('/dashboard');
    });

    // Support page (public)
    router.get('/support', (req, res) => {
        res.render('pages/support', {
            title: 'Support & Refunds',
            success: req.query.success
        });
    });

    // Admin: approve refund request
    router.post('/admin/bookings/:id/refund', ensureAdmin, (req, res) => {
        const bookingId = req.params.id;
        const booking = busData.bookings.find(b => b.id === bookingId);
        if (!booking) {
            return res.status(400).render('pages/error', {
                title: 'Booking not found',
                message: 'Could not find the specified booking.'
            });
        }

        booking.refundRequested = true;
        booking.refundStatus = 'Refunded';
        booking.status = 'Refunded';

        res.redirect('/dashboard');
    });

    // Client: request refund (keeps record, marks as pending)
    router.post('/refund', (req, res) => {
        const { bookingId, name, reason } = req.body;

        if (!bookingId || !name || !reason) {
            return res.status(400).render('pages/error', {
                title: 'Missing information',
                message: 'Booking ID, name, and reason are required to process a refund request.'
            });
        }

        const booking = busData.bookings.find(b => b.id === bookingId);
        if (!booking) {
            return res.status(400).render('pages/error', {
                title: 'Booking not found',
                message: 'We could not find the booking to refund.'
            });
        }

        if (booking.passenger && booking.passenger.trim().toLowerCase() !== name.trim().toLowerCase()) {
            return res.status(400).render('pages/error', {
                title: 'Name mismatch',
                message: 'The name you entered does not match the name on the booking.'
            });
        }

        booking.refundRequested = true;
        booking.refundStatus = 'Pending';
        booking.refundReason = reason.trim();

        res.render('pages/receipt', {
            title: 'Booking receipt',
            booking
        });
    });

    // Booking Confirmation Step
    router.post('/book/confirm', (req, res) => {
        const { route, date, passengers } = req.body;
        // Minimal validation (in a real app, use proper validation/middleware)
        if (!route || !date || !passengers) {
            return res.status(400).render('pages/error', {
                title: 'Invalid booking',
                message: 'Please select a valid route, date, and number of passengers before proceeding.'
            });
        }

        // Ensure date is not in the past (must be today or later)
        const selectedDate = new Date(date);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (selectedDate < today) {
            return res.status(400).render('pages/error', {
                title: 'Invalid date',
                message: 'Please select a travel date that is today or in the future.'
            });
        }

        res.render('pages/confirm', {
            title: 'Confirm Booking',
            booking: { route, date, passengers }
        });
    });

    // Booking Submission (creates booking and shows receipt)
    router.post('/book', (req, res) => {
        const { name, contact, passengers, route, date } = req.body;

        // Validate name: letters, spaces, and ñ/Ñ only
        const nameIsValid = /^[A-Za-zÑñ ]+$/.test(name.trim());
        if (!nameIsValid) {
            return res.status(400).render('pages/error', {
                title: 'Invalid name',
                message: 'Name may only contain letters, spaces, and ñ/Ñ.'
            });
        }

        // Validate contact: allow either email or 11-digit phone number (digits only)
        const isPhone = /^\d{11}$/.test(contact);
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);

        if (!isPhone && !isEmail) {
            return res.status(400).render('pages/error', {
                title: 'Invalid contact',
                message: 'Contact must be a valid email or an 11-digit phone number (digits only).'
            });
        }

        const newBooking = {
            id: `VB-${Date.now()}`,
            passenger: name,
            contact,
            passengers,
            route,
            date,
            status: 'Confirmed',
            refundRequested: false,
            refundStatus: null
        };
        busData.bookings.push(newBooking);

        // Render a receipt directly instead of redirecting
        res.render('pages/receipt', {
            title: 'Booking receipt',
            booking: newBooking
        });
    });

    return router;
};