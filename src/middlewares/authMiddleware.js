import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';

// 1. Verify JWT & Attach User to Request
export const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Not authorized, no token provided');
  }

  try {
    // Verify token signature
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user object (excluding password) to request
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      throw new ApiError(401, 'User associated with this token no longer exists');
    }

    // Check account status
    if (user.status === 'suspended') {
      throw new ApiError(403, 'Your account has been suspended. Please contact support');
    }

    if (user.status === 'pending') {
      throw new ApiError(403, 'Your account registration is pending admin approval');
    }

    // Check account lock status
    if (user.isLocked && user.lockUntil > Date.now()) {
      throw new ApiError(
        423,
        'Account is temporarily locked due to multiple failed login attempts. Try again later'
      );
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(401, 'Not authorized, token validation failed or expired');
  }
});

// 2. Role-Based Access Control (RBAC)
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApiError(
        403,
        `User role '${req.user?.role || 'guest'}' is not authorized to access this resource`
      );
    }
    next();
  };
};