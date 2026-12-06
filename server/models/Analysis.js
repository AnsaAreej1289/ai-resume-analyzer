const mongoose = require("mongoose");

module.exports = mongoose.model(
  "Analysis",
  new mongoose.Schema(
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
      jobTitle: String,
      jobDescription: String,
      matchScore: Number,
      verdict: { label: String, reason: String },
      scores: { skills: Number, experience: Number, projects: Number, ats: Number },
      summary: String,
      strengths: [String],
      matchedSkills: [String],
      missingSkills: [String],
      gaps: [
        {
          _id: false,
          skill: String,
          priority: String,
          whyItMatters: String,
          timeNeeded: String,
          projectIdea: String,
          learnWith: String,
          howToLearn: String,
        },
      ],
      atsIssues: [String],
      rewrittenBullets: [{ _id: false, original: String, improved: String }],
      improvements: [String],
      suggestedKeywords: [String],
      roadmap: [
        {
          _id: false,
          week: String,
          goal: String,
          tasks: [String],
          deliverable: String,
          task: String,
        },
      ],
      interviewQuestions: [
        {
          _id: false,
          type: { type: String }, // "type: { type: String }" because plain "type" is reserved in Mongoose
          question: String,
          tip: String,
        },
      ],
    },
    { timestamps: true }
  )
);