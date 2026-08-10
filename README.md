# Banking System Backend API

A secure, robust, and scalable Banking Backend RESTful API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. This repository provides complete user authentication, role-based access control (RBAC), security protections (account lockouts, password hashing), and administrative workflow management.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture & Project Structure](#-architecture--project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
  - [Authentication Routes](#authentication-routes)
  - [Profile Routes](#profile-routes)
  - [Password Management & OTP](#password-management--otp)
  - [Admin Routes](#admin-routes)
- [Security Mechanisms](#-security-mechanisms)
- [Testing with Thunder Client / Postman](#-testing-with-thunder-client--postman)

---

## 🚀 Features

- **User Authentication & Authorization**: JWT (JSON Web Tokens) with Bearer token header handling.
- **Role-Based Access Control (RBAC)**: Support for `customer` and `admin` roles with route protection.
- **Registration Approval Workflow**: New customer accounts start in `pending` status and require administrative approval before login.
- **Brute-Force Protection**: Automatic account lockout (`423 Locked`) after 5 consecutive failed login attempts for 15 minutes.
- **Password Security**: Automatic password hashing via `bcryptjs` in Mongoose pre-save hooks.
- **Forgot & Reset Password**: Simulated 6-digit OTP generation with 10-minute expiration enforcement.
- **Profile Management**: Protected profile retrieval and updates for authenticated users.

---

## 🛠 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB & Mongoose ORM
- **Security & Authentication**: `jsonwebtoken`, `bcryptjs`
- **Utility**: `dotenv`, custom error handling (`ApiError`), custom response formatting (`ApiResponse`), and `asyncHandler` wrappers.

---

## 📁 Architecture & Project Structure

```text
banking-backend/
├── src/
│   ├── config/
│   │   └── db.js                       # MongoDB connection setup
│   ├── controllers/
│   │   ├── accountController.js        # Account, Current, Saving
│   │   ├── adminController.js          # Administrative workflows (approve/reject/pending users)
│   │   └── authController.js           # Login, register, profile, OTP reset logic
│   │   ├── transactionController.js    # Transaction, History, Summary
│   ├── middleware/
│   │   ├── authMiddleware.js           # JWT verification & role authorization (protect, authorize)
│   │   └── errorMiddleware.js          # Global error handler
│   │   └── rateLimiterMiddleware.js    # Rate Limiiter
│   │   └── validateMiddleware.js       # Validate
│   ├── models/
│   │   └── Account.js                  # Mongoose schema for Account
│   │   └── AuditLog.js                 # Mongoose schema for AuditLog
│   │   └── Benificiary.js              # Mongoose schema for Benificiary
│   │   └── Bill.js                     # Mongoose schema for Bill
│   │   └── Card.js                     # Mongoose schema for Card
│   │   └── Loan.js                     # Mongoose schema for Loan
│   │   └── Notification.js             # Mongoose schema for Notification
│   │   └── Transaction.js              # Mongoose schema for Transaction
│   │   └── User.js                     # Mongoose schema for User/Customer/Admin
│   ├── routes/
│   │   ├── accountRoutes.js            # Account routes
│   │   └── adminRoutes.js              # Admin routes
│   │   └── authRoutes.js               # Public & customer auth routes
│   │   └── transactionRoutes.js        # Transaction routes
│   ├── utils/
│   │   ├── ApiError.js                 # Custom Error wrapper
│   │   ├── ApiResponse.js              # Standardized Response wrapper
│   │   └── asyncHandler.js             # Try-catch wrapper for async route handlers
│   └── server.js                       # Express app initialization & port listening
├── .env.example                        # Environment configuration template
├── package.json
└── README.md
```

## ⚙️ Getting Started

### Prerequisites
- Node.js (v16+ recommended)
- MongoDB Atlas connection URI

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/hashir-zahid/banking-backend
   cd banking-backend
2. **Install Dependencies**
    ```Bash
        npm install
3. **Configure Environment Variables**
        Create a .env file in the root directory

4. **Run Development Server**
   ```Bash
        npm run dev

## 📸 API Testing & Workflow Screenshots

Below is the complete end-to-end testing lifecycle for the Banking Backend API, covering registration workflows, admin approvals, security lockouts, and OTP password resets.

---

### 1. Customer Registration & Pending Status
When a new customer registers, their account is initialized with `status: pending`. They cannot log in until an administrator approves their request.

![Customer Registration](public/pending-customer.png)

---

### 2. Login Blocked (Approval Pending)
If a newly registered customer attempts to log in while their status is still `pending`, the server rejects the request with a `403 Forbidden` response.

![Approval Pending Login Error](public/pending-approval.png)

---

### 3. Admin Login
The system administrator logs into the portal to receive a Bearer JWT token, granting access to administrative workflows.

![Admin Login](public/admin-login.png)

---

### 4. Current User Info (`/auth/profile`)
Fetching details of the currently authenticated user using the `Authorization: Bearer <token>` header.

![Current User Info](public/current-user-info.png)

---

### 5. Forgot Password & OTP Generation
When a user requests a password reset, the backend generates a secure 6-digit numeric OTP with a 10-minute expiration window.

![Forgot Password OTP](public/forgot-password-otp-generate.png)

---

### 6. Password Reset Using OTP
The user submits their email, the 6-digit OTP code, and their new password to reset their credentials successfully.

![Reset Password with OTP](public/reset-password-using-otp.png)

---

### 7. Invalid Credentials Test
Attempting to log in with an incorrect password returns an invalid credentials error and increments the user's failed login attempt counter.

![Invalid Credentials Attempt](public/invalid-credentials.png)

---

### 8. Account Lockout (Brute-Force Protection)
After **5 consecutive failed login attempts**, the account is automatically locked for **15 minutes** (`423 Locked`). Further login attempts are blocked during this timeframe.

![Account Locked 15 Minutes](public/account-locked.png)

---

### 9. Second Customer Registration
A second customer registers on the portal, initializing their profile with a `pending` status awaiting administrator verification.

![Customer 2 Registration](public/customer2-created.png)

---

### 10. Admin Approval & Account Activation
The administrator approves both registered customers, updating their user status from `pending` to `active` to enable system access.

![Admin Approving Customers](public/both-customer-status-active.png)

---

### 11. Customer Accounts Creation
Bank accounts with `accountType: "current"` are initialized and linked to both approved customer profiles (`PKR1000000001` and `PKR1000000002`).

![Accounts Created](public/accounts-created-both-customer.png)

---

### 12. Approved Customer Login
With their accounts set to `active`, customer 1 successfully log in to obtain their authentication token.

![Approved Customer Login](public/login-customer1-after-approved.png)

---

### 13. Inter-Customer Money Transfer
Customer 1 initiates a transfer of PKR 500 to Customer 2 using their respective account numbers.

![Money Transfer Request](public/c1-transfer-money-to-c2.png)

---

### 14. Real-Time Balance Updates
The balances of both customers update automatically in the MongoDB `accounts` collection—Customer 1's balance decreases by PKR 500 while Customer 2's balance increases by PKR 500.

![Updated Balances](public/balance-updated.png)

---

### 15. Transaction History Record
A completed transaction record is created and stored in the `transactions` collection for audit and history tracking.

![Transaction Audit Record](public/transaction-history.png)