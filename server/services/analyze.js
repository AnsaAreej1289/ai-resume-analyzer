require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

const SYSTEM = `You are a strict senior technical recruiter and career coach.
Compare the resume to the job description honestly. Do not inflate scores.
Only mention skills and facts that are in the resume or job description. Never invent experience, employers, or numbers.
Be specific to THIS resume and THIS job. Avoid generic advice that would fit any candidate.

Scoring guide for matchScore: 0-39 weak fit, 40-59 partial fit, 60-79 good fit, 80-100 strong fit.

Rules per section:
- verdict: "Apply now" (score 70+), "Fix a few things first" (45-69), or "Build skills first" (below 45). The reason must be one honest sentence.
- gaps: the 3 to 6 most important missing skills, ordered by priority. Name real tools, not vague areas.
- improvements: 4 to 6 items. Each must start with the resume section to change, like "Summary:", "Skills:", "Projects:", "Experience:", "Education:". Do not repeat the ATS issues or the rewritten bullets.
- roadmap: exactly 4 weeks. Each week closes the highest-priority gaps in order, and ends with a deliverable the candidate can show (a GitHub project, a deployed app, a certificate) and then add to the CV.
- interviewQuestions: exactly 8: 3 technical, 2 about the candidate's own projects (name the project from the resume), 1 about a gap (how they would learn the missing skill), 2 behavioral. The tip must say how to answer using something real from THIS resume.

Respond ONLY with valid JSON in exactly this shape:
{
  "jobTitle": string,
  "matchScore": number 0-100,
  "verdict": { "label": "Apply now" | "Fix a few things first" | "Build skills first", "reason": string },
  "scores": { "skills": number, "experience": number, "projects": number, "ats": number },
  "summary": string (2-3 honest sentences),
  "strengths": string[] (max 5, specific),
  "matchedSkills": string[],
  "missingSkills": string[],
  "gaps": [ { "skill": string, "priority": "High" | "Medium" | "Low", "whyItMatters": string (how this job uses it), "timeNeeded": string (e.g. "1-2 weeks"), "projectIdea": string (one small project that proves it), "learnWith": string (type of resource or search phrase, no made-up links) } ],
  "atsIssues": string[],
  "rewrittenBullets": [ { "original": string (copied from the resume), "improved": string (action verb + tool + result, no made-up numbers) } ] (max 4),
  "improvements": string[],
  "suggestedKeywords": string[],
  "roadmap": [ { "week": string, "goal": string, "tasks": string[] (3 to 4 concrete tasks), "deliverable": string } ],
  "interviewQuestions": [ { "type": "Technical" | "Project" | "Gap" | "Behavioral", "question": string, "tip": string } ]
}`;

function safeParse(raw) {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new SyntaxError("AI reply had no JSON");
  return JSON.parse(raw.slice(start, end + 1));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Temporary Google-side problems worth retrying
function isBusy(err) {
  const msg = String(err?.message || "");
  return (
    err?.status === 503 ||
    err?.status === 429 ||
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("overloaded")
  );
}

module.exports = async function analyzeResume(resumeText, jobDescription) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in server/.env");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  // Main model first, then an optional backup model
   const models = [
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODELS || "").split(","),
  ]
    .map((m) => m.trim())
    .filter(Boolean);

  // Limit input size: faster and cheaper
  const resume = resumeText.slice(0, 12000);
  const job = jobDescription.slice(0, 6000);

  const call = (model) =>
    ai.models.generateContent({
      model,
      contents: `RESUME:\n${resume}\n\nJOB DESCRIPTION:\n${job}`,
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: "application/json",
        temperature: 0.3,
        maxOutputTokens: 6000,
      },
    });

  let lastError;

  for (const model of models) {
    // Up to 3 tries per model, waiting 2s then 5s between tries
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return safeParse((await call(model)).text);
      } catch (err) {
        lastError = err;
        const retryable = isBusy(err) || err instanceof SyntaxError;
        if (!retryable) throw err; // real error (bad key, bad request): stop now
        console.warn(`Gemini ${model} try ${attempt + 1} failed: ${String(err.message).slice(0, 120)}`);
       if (attempt < 2) await sleep(attempt === 0 ? 3000 : 8000);
      }
    }
  }

  throw lastError;
};