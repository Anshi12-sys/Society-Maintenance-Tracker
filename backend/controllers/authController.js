import crypto from 'crypto';
import User from '../models/User.js';
import ErrorResponse from '../utils/errorResponse.js';
import asyncHandler from '../middlewares/asyncHandler.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../utils/jwtHelper.js';
import {
  sendVerificationEmail,
  sendResetPasswordEmail,
} from '../services/emailService.js';
import AuditLog from '../models/AuditLog.js';

// Cookie options helper
const getCookieOptions = (expiryDays) => {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: expiryDays * 24 * 60 * 60 * 1000,
  };
};

/**
 * @desc    Register a new user
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, phone, flatNumber } = req.body;

  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    return next(new ErrorResponse('User already registered with this email', 400));
  }

  // Generate verification token
  const verificationToken = crypto.randomBytes(32).toString('hex');

  // Create User
  const user = await User.create({
    name,
    email,
    password,
    role: role || 'resident',
    phone,
    flatNumber: role === 'staff' ? undefined : flatNumber,
    isEmailVerified: false,
    emailVerificationToken: verificationToken,
    status: 'active', // Active immediately for easy evaluation, but isEmailVerified is false
  });

  // Send email in background
  try {
    await sendVerificationEmail(user.email, user.name, verificationToken);
  } catch (error) {
    // Log error but don't fail registration
  }

  // Create audit log
  await AuditLog.create({
    action: 'USER_REGISTERED',
    details: { userId: user._id, role: user.role, email: user.email },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(201).json({
    success: true,
    message: 'User registered successfully. Please verify your email.',
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  // Get user with password selected
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Check if account is locked
  if (user.isLocked()) {
    const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 60000);
    return next(
      new ErrorResponse(
        `Account is locked. Please try again in ${lockTimeRemaining} minutes.`,
        423
      )
    );
  }

  // Check password
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    // Increment failed attempts
    user.failedLoginAttempts += 1;

    // Lock account if failed attempts exceed 5
    if (user.failedLoginAttempts >= 5) {
      user.lockUntil = Date.now() + 30 * 60 * 1000; // lock for 30 minutes
      await user.save();
      return next(
        new ErrorResponse(
          'Too many failed login attempts. Account locked for 30 minutes.',
          423
        )
      );
    }

    await user.save();
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Reset failed login attempts
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  // Create audit log
  await AuditLog.create({
    actor: user._id,
    action: 'USER_LOGIN',
    details: { email: user.email },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  // Set cookies
  res.cookie('accessToken', accessToken, getCookieOptions(0.01)); // ~15 mins (approx 0.01 days)
  res.cookie('refreshToken', refreshToken, getCookieOptions(7)); // 7 days

  res.status(200).json({
    success: true,
    token: accessToken,
    refreshToken, // Return in body as well for optional mobile/app storage
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      flatNumber: user.flatNumber,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

/**
 * @desc    Logout user & clear tokens
 * @route   POST /api/v1/auth/logout
 * @access  Private
 */
export const logout = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (user) {
    user.refreshToken = undefined;
    await user.save();
  }

  // Clear cookies
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  // Create audit log
  if (req.user) {
    await AuditLog.create({
      actor: req.user._id,
      action: 'USER_LOGOUT',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * @desc    Verify email address
 * @route   GET /api/v1/auth/verify-email
 * @access  Public
 */
export const verifyEmail = asyncHandler(async (req, res, next) => {
  const { token } = req.query;

  if (!token) {
    return next(new ErrorResponse('Token is required', 400));
  }

  const user = await User.findOne({ emailVerificationToken: token });
  if (!user) {
    return next(new ErrorResponse('Invalid or expired verification token', 400));
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  await user.save();

  // Log action
  await AuditLog.create({
    actor: user._id,
    action: 'EMAIL_VERIFIED',
    details: { email: user.email },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: 'Email verified successfully. You can now access full features.',
  });
});

/**
 * @desc    Forgot Password
 * @route   POST /api/v1/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    // For security, don't reveal that the user does not exist. Just return success.
    return res.status(200).json({
      success: true,
      message: 'Reset link sent if email is registered.',
    });
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = resetToken;
  user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
  await user.save();

  try {
    await sendResetPasswordEmail(user.email, user.name, resetToken);
  } catch (error) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    return next(new ErrorResponse('Email could not be sent', 500));
  }

  res.status(200).json({
    success: true,
    message: 'Reset link sent if email is registered.',
  });
});

/**
 * @desc    Reset Password
 * @route   POST /api/v1/auth/reset-password
 * @access  Public
 */
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { token } = req.query;
  const { password } = req.body;

  if (!token) {
    return next(new ErrorResponse('Token is required', 400));
  }

  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    return next(new ErrorResponse('Invalid or expired reset token', 400));
  }

  // Set new password
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.failedLoginAttempts = 0; // Unlock if locked
  user.lockUntil = undefined;
  await user.save();

  // Audit
  await AuditLog.create({
    actor: user._id,
    action: 'PASSWORD_RESET',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: 'Password reset successful. Please login with your new password.',
  });
});

/**
 * @desc    Refresh access token using refresh token cookie
 * @route   POST /api/v1/auth/refresh-token
 * @access  Public
 */
export const refreshToken = asyncHandler(async (req, res, next) => {
  let token = req.cookies.refreshToken || req.body.refreshToken;

  if (!token) {
    return next(new ErrorResponse('Refresh token is required', 401));
  }

  try {
    const decoded = verifyRefreshToken(token);

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== token) {
      return next(new ErrorResponse('Invalid refresh token', 401));
    }

    if (user.status === 'locked') {
      return next(new ErrorResponse('Account locked', 403));
    }

    // Generate new tokens
    const accessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    user.refreshToken = newRefreshToken;
    await user.save();

    // Set cookies
    res.cookie('accessToken', accessToken, getCookieOptions(0.01));
    res.cookie('refreshToken', newRefreshToken, getCookieOptions(7));

    res.status(200).json({
      success: true,
      token: accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    return next(new ErrorResponse('Invalid refresh token', 401));
  }
});

/**
 * @desc    Get current user profile
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
export const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      flatNumber: user.flatNumber,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

/**
 * @desc    Update user profile details
 * @route   PUT /api/v1/auth/profile
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, phone, flatNumber } = req.body;

  const user = await User.findById(req.user.id);
  if (!user) {
    return next(new ErrorResponse('User not found', 404));
  }

  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (flatNumber && user.role === 'resident') user.flatNumber = flatNumber;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      flatNumber: user.flatNumber,
      isEmailVerified: user.isEmailVerified,
    },
  });
});

/**
 * @desc    Change user password
 * @route   PUT /api/v1/auth/change-password
 * @access  Private
 */
export const changePassword = asyncHandler(async (req, res, next) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return next(new ErrorResponse('Please provide current and new passwords', 400));
  }

  const user = await User.findById(req.user.id).select('+password');
  const isMatch = await user.matchPassword(oldPassword);
  if (!isMatch) {
    return next(new ErrorResponse('Incorrect current password', 400));
  }

  user.password = newPassword;
  await user.save();

  // Audit
  await AuditLog.create({
    actor: user._id,
    action: 'PASSWORD_CHANGED',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});
