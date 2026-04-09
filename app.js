const express = require('express');
const path = require('path');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
const app = express();

/**
 * --- CONFIGURATION ---
 */
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout'); 
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session support (simple admin authentication)
app.use(
    session({
        secret: process.env.SESSION_SECRET || 'transit-eye-secret',
        resave: false,
        saveUninitialized: false,
        cookie: { maxAge: 1000 * 60 * 60 * 2 }
    })
);

// Make isAdmin available to views
app.use((req, res, next) => {
    res.locals.isAdmin = Boolean(req.session && req.session.isAdmin);
    next();
});

// Global Logging Middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

/**
 * --- DATA MODEL ---
 * Expanded to include vice-versa routes and more Bicol destinations
 */
const transitData = {
    popularRoutes: [
        // Outbound from Bicol
        { id: 1, from: 'Bicol', to: 'Baguio', price: 1450, time: '15h 30m', rating: 4.9, type: 'Outbound' },
        { id: 2, from: 'Bicol', to: 'Cubao', price: 850, time: '9h 15m', rating: 4.8, type: 'Outbound' },
        { id: 3, from: 'Bicol', to: 'Angeles', price: 1100, time: '11h 45m', rating: 4.7, type: 'Outbound' },
        { id: 4, from: 'Bicol', to: 'Pasay', price: 875, time: '9h 45m', rating: 4.8, type: 'Outbound' },
        
        // Inbound to Bicol (Vice Versa)
        { id: 5, from: 'Baguio', to: 'Bicol', price: 1450, time: '16h 00m', rating: 4.8, type: 'Inbound' },
        { id: 6, from: 'Cubao', to: 'Bicol', price: 850, time: '9h 30m', rating: 4.9, type: 'Inbound' },
        { id: 7, from: 'Angeles', to: 'Bicol', price: 1100, time: '12h 00m', rating: 4.7, type: 'Inbound' },
        { id: 8, from: 'Pasay', to: 'Bicol', price: 875, time: '10h 00m', rating: 4.8, type: 'Inbound' },
        
        // Regional Hubs
        { id: 9, from: 'Bicol', to: 'Lucena', price: 550, time: '5h 20m', rating: 4.6, type: 'Regional' },
        { id: 10, from: 'Lucena', to: 'Bicol', price: 550, time: '5h 30m', rating: 4.5, type: 'Regional' }
    ],
    bookings: [
        {
            id: 'VB-8801',
            passenger: 'Juan Dela Cruz',
            contact: 'juan.dela.cruz@example.com',
            passengers: 1,
            route: 'Bicol to Cubao',
            date: '2026-12-15',
            status: 'Confirmed',
            refundRequested: false,
            refundStatus: null,
            refundReason: null
        }
    ]
};

/**
 * --- ROUTES ---
 */
const mainRoutes = require('./routes/index')(transitData);
app.use('/', mainRoutes);

// 404 Handler
app.use((req, res) => {
    res.status(404).render('pages/error', { 
        title: '404 - Not Found', 
        message: 'TransitEye could not find the requested destination.' 
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`TransitEye x Ampongan Server running on http://localhost:${PORT}`);
});