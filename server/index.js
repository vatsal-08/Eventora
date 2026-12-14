const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const authRoutes = require("./routes/auth.js");
const eventRoutes = require("./routes/events.js");
const bookingRoutes = require("./routes/booking.js");
const { connectDatabase } = require("./db_connect.js");

dotenv.config();

const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173", "https://eventora-beta-five.vercel.app"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"], // Added PUT/DELETE in case your routes need them
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure DB is connected before handling any API requests in serverless environments
app.use(async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    console.error("Database connection failed:", err);
    res.status(500).json({ error: "Database connection failed" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);

// Health check route to easily test deployment
app.get("/", (req, res) => {
  res.send("API is running...");
});

// Only listen locally; Vercel handles the server in production
const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Required for Vercel serverless functions
module.exports = app;
