import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';


// Add this directly to src/controllers/authController.js
export const seedAdmin = async (req, res) => {
  try {
    let user = await User.findOne({ email: 'hashir@gmail.com' });

    if (user) {
      user.password = 'hashir123'; // Triggers password hashing in userSchema.pre('save')
      user.role = 'admin';
      user.status = 'active';
      user.isLocked = false;
      user.loginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Admin updated successfully and password re-hashed',
        data: { email: user.email, role: user.role, status: user.status }
      });
    }

    user = await User.create({
      firstName: 'Hashir',
      lastName: 'Admin',
      email: 'hashir@gmail.com',
      password: 'hashir123',
      phoneNumber: '+923000000000',
      role: 'admin',
      status: 'active',
      isLocked: false,
      loginAttempts: 0
    });

    return res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      data: { email: user.email, role: user.role, status: user.status }
    });
  } catch (error) {
    console.error('Seed Admin Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// Helper: Generate JWT Token
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: '1d',
  });
};

// 1. Register New User
export const registerUser = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, phoneNumber } = req.body;

  const existingUser = await User.findOne({
    $or: [{ email }, { phoneNumber }],
  });

  if (existingUser) {
    throw new ApiError(400, 'User with this email or phone number already exists');
  }

  // Initial user registration starts with "pending" status requiring admin approval
  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    phoneNumber,
    role: 'customer',
    status: 'pending',
  });

  const createdUser = await User.findById(user._id).select('-password');

  return res.status(201).json(
    new ApiResponse(
      201,
      createdUser,
      'Registration submitted successfully. Your account is pending admin approval.'
    )
  );
});

// 2. Login User (With Account Lock Protections)
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select password field since it's hidden by default in schema
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password credentials');
  }

  // Check if account is locked
  if (user.isLocked && user.lockUntil > Date.now()) {
    const remainingMinutes = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
    throw new ApiError(
      423,
      `Account is locked due to multiple failed login attempts. Try again in ${remainingMinutes} minutes.`
    );
  }

  // Verify Password
  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    await user.incLoginAttempts();
    throw new ApiError(401, 'Invalid email or password credentials');
  }

  // Check Account Status
  if (user.status === 'pending') {
    throw new ApiError(403, 'Your account registration is still pending admin approval');
  }

  if (user.status === 'suspended') {
    throw new ApiError(403, 'Your account has been suspended. Please contact customer support.');
  }

  // Reset login attempts on successful authentication
  await user.resetLoginAttempts();

  const token = generateToken(user._id, user.role);
  const userResponse = await User.findById(user._id).select('-password');

  return res.status(200).json(
    new ApiResponse(
      200,
      { user: userResponse, token },
      'User logged in successfully'
    )
  );
});

// 3. Get Current User Profile
export const getUserProfile = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(200, req.user, 'Profile details fetched successfully')
  );
});

// 4. Update Profile Info
export const updateUserProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phoneNumber } = req.body;

  const user = await User.findById(req.user._id);

  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (phoneNumber) user.phoneNumber = phoneNumber;

  const updatedUser = await user.save();

  return res.status(200).json(
    new ApiResponse(200, updatedUser, 'Profile updated successfully')
  );
});

// 5. Change Password
export const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.matchPassword(oldPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password provided is incorrect');
  }

  user.password = newPassword;
  await user.save();

  return res.status(200).json(
    new ApiResponse(200, null, 'Password updated successfully')
  );
});

//forgot password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Generate 6-digit OTP string
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

  // Assign to the two flat schema fields
  user.otp = otpCode;
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await user.save({ validateBeforeSave: false });

  return res.status(200).json(
    new ApiResponse(200, { simulatedOtp: otpCode }, 'OTP generated successfully')
  );
});

// 7. Reset Password with OTP
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  // Query user including password and otp fields
  const user = await User.findOne({ email }).select('+password +otp +otpExpires');

  if (!user || !user.otp || String(user.otp).trim() !== String(otp).trim()) {
    throw new ApiError(400, 'Invalid OTP code');
  }

  if (!user.otpExpires || new Date(user.otpExpires).getTime() < Date.now()) {
    throw new ApiError(400, 'OTP code has expired');
  }

  // Update password and clear OTP fields
  user.password = newPassword;
  user.otp = undefined;
  user.otpExpires = undefined;

  await user.save();

  return res.status(200).json(
    new ApiResponse(200, null, 'Password reset successful. You can now log in.')
  );
});

// 8. Verify OTP (For Transfers / Actions)
export const verifyOtp = asyncHandler(async (req, res) => {
  const { otp } = req.body;

  const user = await User.findById(req.user._id).select('+otp +otpExpires');

  if (!user || !user.otp || String(user.otp).trim() !== String(otp).trim()) {
    throw new ApiError(400, 'Invalid OTP code');
  }

  if (!user.otpExpires || new Date(user.otpExpires).getTime() < Date.now()) {
    throw new ApiError(400, 'OTP code has expired');
  }

  user.otp = undefined;
  user.otpExpires = undefined;
  await user.save();

  return res.status(200).json(
    new ApiResponse(200, null, 'OTP verified successfully')
  );
});