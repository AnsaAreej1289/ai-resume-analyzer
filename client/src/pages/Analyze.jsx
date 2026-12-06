import { useState, useRef, useEffect } from "react";
import api from "../api";
import Result from "../components/Result";

const MAX_SIZE = 5 * 1024 * 1024;

export default function Analyze() {
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const resultRef = useRef(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  const pickFile = (e) => {
    const f = e.target.files[0];
    setError("");
    if (!f) return setFile(null);
    if (f.type !== "application/pdf") {
      setFile(null);
      e.target.value = "";
      return setError("Only PDF files are allowed");
    }
    if (f.size > MAX_SIZE) {
      setFile(null);
      e.target.value = "";
      return setError("File is too large. Maximum size is 5 MB");
    }
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!file) return setError("Please choose a PDF resume");
   if (!jobDescription.trim()) {
  return setError("Please paste a job description");
}

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jobDescription", jobDescription);

    setLoading(true);
    try {
      const { data } = await api.post("/analyze", formData);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="card">
        <h2>AI Resume Analyzer</h2>
        <p>
          Upload your CV and a job description. Get a match score, missing skills, ATS fixes,
          rewritten bullets, a 4-week learning plan, and interview questions.
        </p>
        <p style={{ fontSize: 13, color: "#6b7280", margin: 0 }}>
          Your resume text is analyzed and never stored. Only the results are saved, and you can
          delete them anytime from History.
        </p>
      </div>

      <form className="card" onSubmit={submit}>
        <h2>Analyze your resume</h2>
        <label>Resume (PDF, max 5MB)</label>
        <input type="file" accept="application/pdf" onChange={pickFile} />
        <label>Job description</label>
        <textarea
          rows="8"
          placeholder="Paste the full job description here..."
          value={jobDescription}
          maxLength={6000}
          onChange={(e) => setJobDescription(e.target.value)}
          required
        />
        <span style={{ fontSize: 12, color: "#6b7280", textAlign: "right" }}>
          {jobDescription.length} / 6000
        </span>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={loading}>
          {loading ? "Analyzing... (10-20 seconds)" : "Analyze"}
        </button>
      </form>

      <div ref={resultRef}>{result && <Result data={result} />}</div>
    </>
  );
}