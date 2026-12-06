const router = require("express").Router();
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const extractText = require("../utils/parsePdf");
const analyzeResume = require("../services/analyze");
const Analysis = require("../models/Analysis");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    file.mimetype === "application/pdf"
      ? cb(null, true)
      : cb(new Error("Only PDF files allowed")),
});

// Return JSON errors for upload problems (too large, wrong type)
const handleUpload = (req, res, next) => {
  upload.single("resume")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ error: "File is too large. Maximum size is 5 MB." });
    }
    return res.status(400).json({ error: err.message || "Upload failed" });
  });
};

// 15 analyses per hour per user (protects your free AI quota)
const analyzeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  keyGenerator: (req) => String(req.userId),
  message: { error: "Too many analyses. Please try again in an hour." },
});

// Create a new analysis
router.post("/", auth, analyzeLimiter, handleUpload, async (req, res) => {
  try {
    const { jobDescription } = req.body;
    if (!req.file || !jobDescription?.trim()) {
      return res.status(400).json({ error: "Resume PDF and job description required" });
    }

    let resumeText;
    try {
      resumeText = await extractText(req.file.buffer);
    } catch (e) {
      console.error("PDF ERROR:", e);
      return res.status(400).json({
        error: "Could not read this PDF. Export a fresh PDF from Word or Google Docs.",
      });
    }

    if (resumeText.length < 100) {
      return res.status(400).json({
        error: "Could not read text from this PDF. It may be scanned. Use a text-based PDF.",
      });
    }

    const result = await analyzeResume(resumeText, jobDescription);
    const saved = await Analysis.create({
      user: req.userId,
      jobDescription: jobDescription.slice(0, 6000),
      ...result,
    });
    res.json(saved);
  } catch (err) {
    console.error("ANALYZE ERROR:", err);
    const msg = String(err.message || "");

    if (msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand")) {
      return res.status(503).json({
        error: "The AI service is busy right now. Please try again in a minute.",
      });
    }
    if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
      return res.status(429).json({ error: "AI limit reached. Wait a minute and try again." });
    }
    res.status(500).json({ error: "Analysis failed. Please try again." });
  }
});

// History list
router.get("/", auth, async (req, res) => {
  try {
    const list = await Analysis.find({ user: req.userId })
      .select("jobTitle matchScore createdAt")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    console.error("HISTORY ERROR:", err);
    res.status(500).json({ error: "Could not load your analyses." });
  }
});

// One analysis
router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Not found" });
    }
    const item = await Analysis.findOne({ _id: req.params.id, user: req.userId });
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json(item);
  } catch (err) {
    console.error("OPEN ERROR:", err);
    res.status(500).json({ error: "Could not open this analysis." });
  }
});

// Delete (privacy)
router.delete("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Not found" });
    }
    await Analysis.deleteOne({ _id: req.params.id, user: req.userId });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE ERROR:", err);
    res.status(500).json({ error: "Could not delete this analysis." });
  }
});

module.exports = router;