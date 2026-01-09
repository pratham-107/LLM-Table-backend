const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Auth Controller - Handles all authentication-related operations
 */
class AuthController {
  /**
   * Register a new user
   */
  static async register(req, res) {
    try {
      const { username, email, password } = req.body;

      // Validation
      if (!username || !email || !password) {
        return res.status(400).json({
          success: false,
          error: "All fields are required",
          message: "Please provide username, email, and password",
        });
      }

      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [{ email }, { username }],
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          error: "User already exists",
          message:
            existingUser.email === email
              ? "Email is already registered"
              : "Username is already taken",
        });
      }

      // Create new user
      const user = new User({
        username,
        email,
        password,
      });

      await user.save();

      // Generate JWT token
      const token = user.generateAuthToken();

      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
          },
          token,
        },
      });
    } catch (error) {
      console.error("Registration error:", error);
      console.error("Error details:", {
        name: error.name,
        code: error.code,
        message: error.message,
        stack: error.stack,
      });

      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          error: "Duplicate field value",
          message: "Username or email already exists",
        });
      }

      if (error.name === "ValidationError") {
        const errors = Object.values(error.errors).map((err) => err.message);
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          message: errors.join(", "),
        });
      }

      res.status(500).json({
        success: false,
        error: "Server error",
        message: error.message || "Internal server error",
        ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
      });
    }
  }

  /**
   * Login user
   */
  static async login(req, res) {
    try {
      const { identifier, password } = req.body;

      // Validation
      if (!identifier || !password) {
        return res.status(400).json({
          success: false,
          error: "All fields are required",
          message: "Please provide email/username and password",
        });
      }

      // Find user and verify password
      const user = await User.findByCredentials(identifier, password);

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      // Generate JWT token
      const token = user.generateAuthToken();

      res.json({
        success: true,
        message: "Login successful",
        data: {
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified,
            lastLogin: user.lastLogin,
          },
          token,
        },
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(401).json({
        success: false,
        error: "Authentication failed",
        message: error.message || "Invalid credentials",
      });
    }
  }

  /**
   * Get current user profile
   */
  static async getProfile(req, res) {
    try {
      res.json({
        success: true,
        data: {
          user: {
            id: req.user._id,
            username: req.user.username,
            email: req.user.email,
            role: req.user.role,
            isVerified: req.user.isVerified,
            lastLogin: req.user.lastLogin,
            createdAt: req.user.createdAt,
          },
        },
      });
    } catch (error) {
      console.error("Profile error:", error);
      res.status(500).json({
        success: false,
        error: "Server error",
        message: "Failed to fetch user profile",
      });
    }
  }

  /**
   * Refresh JWT token
   */
  static async refreshToken(req, res) {
    try {
      // Generate new token
      const token = req.user.generateAuthToken();

      res.json({
        success: true,
        message: "Token refreshed successfully",
        data: {
          token,
        },
      });
    } catch (error) {
      console.error("Token refresh error:", error);
      res.status(500).json({
        success: false,
        error: "Server error",
        message: "Failed to refresh token",
      });
    }
  }

  /**
   * Logout user (client-side token removal)
   */
  static async logout(req, res) {
    // In a stateless JWT system, logout is handled client-side by removing the token
    // This endpoint is mainly for logging purposes or future token blacklisting
    res.json({
      success: true,
      message: "Logout successful",
    });
  }

  /**
   * Update user profile
   */
  static async updateProfile(req, res) {
    try {
      const { username, email } = req.body;
      const updates = {};

      if (username) {
        // Check if username is already taken by another user
        const isTaken = await User.isUsernameTaken(username, req.user._id);
        if (isTaken) {
          return res.status(400).json({
            success: false,
            error: "Username already taken",
            message: "Please choose a different username",
          });
        }
        updates.username = username;
      }

      if (email) {
        // Check if email is already taken by another user
        const isTaken = await User.isEmailTaken(email, req.user._id);
        if (isTaken) {
          return res.status(400).json({
            success: false,
            error: "Email already taken",
            message: "Please choose a different email",
          });
        }
        updates.email = email;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          success: false,
          error: "No updates provided",
          message: "Please provide fields to update",
        });
      }

      const user = await User.findByIdAndUpdate(req.user._id, updates, {
        new: true,
        runValidators: true,
      }).select("-password");

      res.json({
        success: true,
        message: "Profile updated successfully",
        data: {
          user,
        },
      });
    } catch (error) {
      console.error("Profile update error:", error);

      if (error.name === "ValidationError") {
        const errors = Object.values(error.errors).map((err) => err.message);
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          message: errors.join(", "),
        });
      }

      res.status(500).json({
        success: false,
        error: "Server error",
        message: "Failed to update profile",
      });
    }
  }

  /**
   * Change user password
   */
  static async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          error: "All fields are required",
          message: "Please provide current password and new password",
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          message: "New password must be at least 6 characters long",
        });
      }

      // Get user with password field
      const user = await User.findById(req.user._id).select("+password");

      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          error: "Invalid password",
          message: "Current password is incorrect",
        });
      }

      // Update password
      user.password = newPassword;
      await user.save();

      res.json({
        success: true,
        message: "Password updated successfully",
      });
    } catch (error) {
      console.error("Password update error:", error);

      if (error.name === "ValidationError") {
        const errors = Object.values(error.errors).map((err) => err.message);
        return res.status(400).json({
          success: false,
          error: "Validation failed",
          message: errors.join(", "),
        });
      }

      res.status(500).json({
        success: false,
        error: "Server error",
        message: "Failed to update password",
      });
    }
  }
}

module.exports = AuthController;
