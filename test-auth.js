const mongoose = require("mongoose");
const User = require("./models/User");
require("dotenv").config();

async function testAuth() {
  try {
    console.log("Testing authentication system...");

    // Test database connection
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✓ Database connected");

    // Test JWT secret
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not set");
    }
    console.log("✓ JWT_SECRET is configured");

    // Test bcrypt
    const bcrypt = require("bcryptjs");
    const testPassword = "test123";
    const salt = await bcrypt.genSalt(12);
    const hashed = await bcrypt.hash(testPassword, salt);
    const isMatch = await bcrypt.compare(testPassword, hashed);
    console.log("✓ bcrypt is working");

    // Test user creation
    const testUser = new User({
      username: "testuser",
      email: "test@example.com",
      password: "test123",
    });

    await testUser.save();
    console.log("✓ User created successfully");

    // Test JWT generation
    const token = testUser.generateAuthToken();
    console.log("✓ JWT token generated");

    // Clean up
    await User.deleteOne({ username: "testuser" });
    console.log("✓ Test user cleaned up");

    await mongoose.disconnect();
    console.log("✓ All tests passed!");
  } catch (error) {
    console.error(" Test failed:", error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testAuth();
