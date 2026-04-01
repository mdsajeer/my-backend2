require('dotenv').config();
const functions = require('firebase-functions');
const express = require('express');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Enable CORS for development and cross-origin requests
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Rate Limiter: Max 5 requests per 15 minutes per IP
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { error: 'Too many requests from this IP, please try again after 15 minutes.' }
});

// Nodemailer Transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

// Reuseable Contact Form Logic
const handleContactForm = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, phone, message } = req.body;

    try {
        console.log('--- Starting Contact Form Submission ---');
        console.log(`From: ${name} (${email})`);

        // Check if transporter is ready (Diagnose security/auth issues)
        try {
            await transporter.verify();
            console.log('Transporter is ready to send emails');
        } catch (verifyError) {
            console.error('Nodemailer verification failed:', verifyError);
            throw new Error('Email server is down. Please contact us directly.');
        }

        // 1. Send Notification Email to Business (Owner)
        const mailOptionsToBusiness = {
            from: `"Techvelter System" <${process.env.GMAIL_USER}>`,
            to: 'techvelter@gmail.com', // Primary business email
            subject: `🚀 New Lead: ${name} (Techvelter Contact Form)`,
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8faff; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); border: 1px solid #e1e8f0;">
                    <div style="background: linear-gradient(135deg, #2B5288 0%, #1c375c 100%); padding: 30px; text-align: center; color: white;">
                        <h1 style="margin: 0; font-size: 24px; letter-spacing: 1px;">New Contact Lead</h1>
                    </div>
                    <div style="padding: 40px; color: #334155; line-height: 1.6;">
                        <p style="margin-top: 0; font-size: 16px;">You have received a new message through your website contact form:</p>
                        <div style="background: #ffffff; padding: 25px; border-radius: 8px; border-left: 4px solid #2B5288; margin: 25px 0;">
                            <p style="margin-top: 0; margin-bottom: 10px;"><strong>👤 Name:</strong> <span style="color: #2B5288;">${name}</span></p>
                            <p style="margin-bottom: 10px;"><strong>✉️ Email:</strong> <a href="mailto:${email}" style="color: #2B5288;">${email}</a></p>
                            <p style="margin-bottom: 15px;"><strong>📞 Phone:</strong> ${phone}</p>
                            <div style="background: #f1f5f9; padding: 15px; border-radius: 6px; font-style: italic;">
                                <strong>Message:</strong><br>
                                ${message}
                            </div>
                        </div>
                        <p style="font-size: 14px; text-align: center; color: #64748b; margin-top: 30px;">
                            Sent from: <strong>Techvelter Official Landing Page</strong>
                        </p>
                    </div>
                    <div style="background: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8;">
                        &copy; 2026 Techvelter System. All rights reserved.
                    </div>
                </div>
            `
        };

        // 2. Send Auto-Response Email to User (Customer)
        const mailOptionsToUser = {
            from: `"Techvelter Official" <${process.env.GMAIL_USER}>`,
            to: email,
            subject: 'Thank You for Reaching Out to Techvelter',
            html: `
                <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 15px 40px rgba(0,0,0,0.08); border: 1px solid #edf2f7;">
                    <div style="background: #2B5288; padding: 40px 30px; text-align: center; color: white;">
                        <h2 style="margin: 0; font-size: 28px; font-weight: 300;">Hello ${name},</h2>
                        <p style="margin: 10px 0 0; opacity: 0.9;">We've successfully received your message.</p>
                    </div>
                    <div style="padding: 40px 45px; color: #2d3748; text-align: center;">
                        <p style="font-size: 18px; margin-bottom: 25px; line-height: 1.6;">Thank you for your interest in <strong>Techvelter</strong>. Our team is currently reviewing your inquiry and will reach out to you within the next 24 business hours.</p>
                        
                        <div style="display: inline-block; background: #f7fafc; padding: 20px 30px; border-radius: 12px; border: 1px dashed #cbd5e0; margin: 20px 0;">
                            <p style="margin: 0; font-size: 14px; color: #4a5568;">Your Message Summary:</p>
                            <p style="margin: 10px 0 0; font-style: italic; color: #2B5288;">"${message.length > 50 ? message.substring(0, 50) + '...' : message}"</p>
                        </div>

                        <div style="margin: 40px 0 20px;">
                            <p style="font-size: 16px; font-weight: 600; color: #1a365d; margin-bottom: 15px;">Discover more of what we do:</p>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                                <div style="padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px;">🚀 Event Organizers</div>
                                <div style="padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px;">💻 Web Solutions</div>
                            </div>
                        </div>
                    </div>
                    <div style="background: linear-gradient(to right, #2B5288, #3b6cad); color: white; padding: 30px; text-align: center;">
                        <h4 style="margin: 0; font-size: 18px;">Pioneering Future Tech</h4>
                        <p style="margin: 5px 0 15px; opacity: 0.8; font-size: 14px;">Web Dev | UI/UX | Workshops | Editing</p>
                        <div style="border-top: 1px solid rgba(255,255,255,0.2); padding-top: 15px; margin-top: 10px; font-size: 12px; opacity: 0.7;">
                            Best Regards,<br><strong>The Techvelter Team</strong>
                        </div>
                    </div>
                </div>
            `
        };

        // Execute both email operations
        await Promise.all([
            transporter.sendMail(mailOptionsToBusiness),
            transporter.sendMail(mailOptionsToUser)
        ]);

        console.log('✅ All emails sent successfully');
        res.status(200).json({ message: 'Success! Your message has been sent successfully.' });

    } catch (error) {
        console.error('❌ Email Logic Failure:', error);
        
        let userMessage = 'Sorry, something went wrong. Please try again later.';
        if (error.message.includes('auth') || error.message.includes('credentials')) {
            userMessage = 'Security: Email authentication failed. Please check app credentials.';
        } else if (error.code === 'EENVELOPE') {
            userMessage = 'Invalid email address provided.';
        } else if (error.message.includes('server is down')) {
            userMessage = error.message;
        }

        res.status(500).json({ 
            error: userMessage,
            details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

// API Endpoints Validation
const contactValidation = [
    body('name').trim().notEmpty().withMessage('Name is required').escape(),
    body('email').isEmail().withMessage('Invalid email address').normalizeEmail(),
    body('phone').trim().notEmpty().withMessage('Phone number is required').escape(),
    body('message').trim().notEmpty().withMessage('Message is required').escape()
];

// Mount endpoints at both /api and root level for robustness in Firebase/Dev environments
app.get(['/', '/api/check', '/check'], (req, res) => {
    res.status(200).json({ status: 'online', timestamp: new Date().toISOString(), message: 'Techvelter API is operational' });
});

app.post(['/api/contact', '/contact'], contactLimiter, contactValidation, handleContactForm);

// Error Handling for undefined routes
app.use((req, res) => {
    res.status(404).json({ error: `Not Found: ${req.url}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({ error: 'Internal Server Error' });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running at http://localhost:${PORT}`);
    });
}

// Export the Express app as a Firebase Function
exports.api = functions.https.onRequest(app);
