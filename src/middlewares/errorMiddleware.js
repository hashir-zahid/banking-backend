import ApiError from '../utils/ApiError.js';

export const notFound = (req, res, next) => {
  const error = new ApiError(404, `Resource not found - ${req.originalUrl}`);
  next(error);
};


export const errorHandler = (err, req, res, next) => {
  let error = err;

  // If the error is NOT an instance of ApiError, transform it
  if (!(error instanceof ApiError)) {
    let statusCode = error.statusCode || 500;
    let message = error.message || 'Internal Server Error';
    let errors = [];

    // --- Handle Mongoose Specific Errors ---

    // Invalid ObjectId (CastError)
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
      statusCode = 400;
      message = `Invalid database ID format for path: ${err.path}`;
    }

    // Duplicate key error (e.g., duplicate email, phone number, account number)
    if (err.code === 11000) {
      statusCode = 400;
      const field = Object.keys(err.keyValue)[0];
      const value = err.keyValue[field];
      message = `A record with ${field} '${value}' already exists`;
    }

    // Schema Validation Error
    if (err.name === 'ValidationError') {
      statusCode = 400;
      message = 'Database validation failed';
      errors = Object.values(err.errors).map((val) => ({
        field: val.path,
        message: val.message,
      }));
    }

    // JWT Expired Error
    if (err.name === 'TokenExpiredError') {
      statusCode = 401;
      message = 'JWT token has expired. Please log in again';
    }

    // JWT Malformed Error
    if (err.name === 'JsonWebTokenError') {
      statusCode = 401;
      message = 'Invalid JWT token signature';
    }

    error = new ApiError(statusCode, message, errors, err.stack);
  }

  // Construct response payload
  const response = {
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors || [],
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  };

  return res.status(error.statusCode).json(response);
};