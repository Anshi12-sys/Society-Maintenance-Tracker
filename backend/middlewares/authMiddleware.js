import User from '../models/User.js';
import { verifyAccessToken } from '../utils/jwtHelper.js';
import ErrorResponse from '../utils/errorResponse.js';
import asyncHandler from './asyncHandler.js';

// Protect routes
export const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Read access token from Authorization header or cookies
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  // Make sure token exists
  if (!token) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  try {
    // Verify token
    const decoded = verifyAccessToken(token);

    // Get user from database
    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new ErrorResponse('User not found with this id', 404));
    }

    if (user.status === 'locked') {
      return next(new ErrorResponse('Your account is locked. Contact admin.', 403));
    }

    if (user.status === 'pending') {
      return next(new ErrorResponse('Your account is pending verification/activation.', 403));
    }

    // Attach user to req object
    req.user = user;
    next();
  } catch (error) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }
});

// Grant access to specific roles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role '${req.user ? req.user.role : 'anonymous'}' is not authorized to access this route`,
          403
        )
      );
    }
    next();
  };
};
