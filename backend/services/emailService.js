import nodemailer from 'nodemailer';
import logger from '../utils/logger.js';

let transporter;

try {
  // Create nodemailer transporter
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.mailtrap.io',
    port: parseInt(process.env.EMAIL_PORT || '2525', 10),
    auth: {
      user: process.env.EMAIL_USER === 'mock_user' ? null : process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS === 'mock_pass' ? null : process.env.EMAIL_PASS,
    },
  });
} catch (error) {
  logger.warn(`Could not initialize Nodemailer transporter: ${error.message}. Emails will be logged to system output.`);
}

/**
 * Send an email
 * @param {Object} options - Email options (to, subject, html, text)
 */
export const sendEmail = async (options) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'noreply@societytracker.com',
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  // If mock/test or credentials missing, log to winston instead of attempting SMTP connection
  const isMock = !process.env.EMAIL_USER || process.env.EMAIL_USER === 'mock_user' || !transporter;

  if (isMock) {
    logger.info(`[MOCK EMAIL SENT]
      TO: ${mailOptions.to}
      SUBJECT: ${mailOptions.subject}
      BODY (HTML): ${mailOptions.html || 'N/A'}
      BODY (TEXT): ${mailOptions.text || 'N/A'}
    `);
    return { mock: true, messageId: 'mock-id-12345' };
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent successfully: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error(`Error sending email to ${options.to}: ${error.message}`);
    // Log fallback content so the developer has the token/verification code
    logger.info(`[FALLBACK EMAIL LOG due to error]
      TO: ${options.to}
      SUBJECT: ${options.subject}
      BODY (TEXT): ${options.text || 'N/A'}
    `);
    return { error: true, message: error.message };
  }
};

/**
 * Send email verification code
 */
export const sendVerificationEmail = async (email, name, token) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #4A90E2; text-align: center;">Welcome to Society Maintenance Tracker</h2>
      <p>Hello ${name},</p>
      <p>Thank you for registering. Please click the button below to verify your email address and activate your account:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${verificationUrl}" style="background-color: #4A90E2; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Verify Email Address</a>
      </div>
      <p>Or copy and paste this URL into your browser:</p>
      <p style="word-break: break-all; color: #888;">${verificationUrl}</p>
      <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
      <p style="font-size: 12px; color: #888; text-align: center;">This is an automated message. Please do not reply directly to this email.</p>
    </div>
  `;

  return await sendEmail({
    to: email,
    subject: 'Verify Your Email Address - Society Tracker',
    text: `Hello ${name},\n\nPlease verify your email by opening this URL: ${verificationUrl}`,
    html,
  });
};

/**
 * Send password reset email
 */
export const sendResetPasswordEmail = async (email, name, token) => {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #D0021B; text-align: center;">Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>You requested a password reset. Please click the button below to choose a new password. This link will expire in 10 minutes.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" style="background-color: #D0021B; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
      </div>
      <p>If you did not request this, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">
      <p style="font-size: 12px; color: #888; text-align: center;">This is an automated message. Please do not reply directly to this email.</p>
    </div>
  `;

  return await sendEmail({
    to: email,
    subject: 'Password Reset Request - Society Tracker',
    text: `Hello ${name},\n\nPlease reset your password by opening this URL: ${resetUrl}`,
    html,
  });
};
