require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");

["MONGO_URI", "JWT_SECRET", "GEMINI_API_KEY", "CLIENT_URL"].forEach((k) => {
  if (!process.env[k]) {
    console.error(`Missing environment variable: ${k}`);
    process.exit(1);
  }
});

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL.split(",").map((u) => u.trim().replace(/\/$/, "")),
  })
);
app.use(express.json({ limit: "100kb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

app.get("/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/analyze", require("./routes/analyze"));

mongoose
  .connect(process.env.MONGO_URI, { dbName: "resume-ai" })
  .then(() => {
    console.log("MongoDB connected");
    app.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error("DB connection failed:", err.message));