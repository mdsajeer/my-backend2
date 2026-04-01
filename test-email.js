require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

console.log('Testing Gmail Security & Protocol...');
console.log('User:', process.env.GMAIL_USER);

transporter.verify((error, success) => {
    if (error) {
        console.error('❌ Gmail Security Check FAILED:');
        console.error(error);
        console.log('\n--- Troubleshooting ---');
        console.log('1. Ensure Two-Factor Authentication (2FA) is ENABLED on your Gmail account.');
        console.log('2. Ensure you are using an "App Password" (16 characters), NOT your regular Gmail password.');
        console.log('3. Check if Gmail is blocking the login attempt (check your inbox for security alerts).');
    } else {
        console.log('✅ Gmail Security Check PASSED!');
        console.log('Your server is correctly authorized to send emails.');
    }
    process.exit();
});
