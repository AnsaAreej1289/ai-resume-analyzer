import { useState } from "react";

const scoreColor = (n) => (n >= 70 ? "#16a34a" : n >= 40 ? "#d97706" : "#dc2626");

function Bar({ label, value }) {
  return (
    <div className="bar-row">
      <span className="bar-label">{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${value}%`, background: scoreColor(value) }} />
      </div>
      <span className="bar-value">{value}%</span>
    </div>
  );
}

function Chips({ items, cls }) {
  return (
    <div className="chips">
      {items?.map((s, i) => <span key={i} className={`chip ${cls}`}>{s}</span>)}
    </div>
  );
}

export default function Result({ data }) {
  const [copiedIndex, setCopiedIndex] = useState(null);
  const color = scoreColor(data.matchScore);

  const copy = async (text, i) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(i);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // clipboard blocked: ignore
    }
  };

  return (
    <>
      {/* Summary */}
      <div className="card hero">
        <h2>{data.jobTitle || "Analysis result"}</h2>
        <button className="no-print" onClick={() => window.print()}>
          Download report (PDF)
        </button>
        <div className="score" style={{ "--p": data.matchScore, "--c": color }}>
          <span>{data.matchScore}%</span>
        </div>
        <p>{data.summary}</p>

        {data.verdict?.label && (
          <div className="verdict">
            <strong>{data.verdict.label}</strong>
            <span>{data.verdict.reason}</span>
          </div>
        )}

        {data.scores && (
          <div style={{ width: "100%" }}>
            <Bar label="Skills" value={data.scores.skills} />
            <Bar label="Experience" value={data.scores.experience} />
            <Bar label="Projects" value={data.scores.projects} />
            <Bar label="ATS readiness" value={data.scores.ats} />
          </div>
        )}
      </div>

      {/* Skills */}
      <div className="card">
        {data.strengths?.length > 0 && (
          <>
            <h3>Your strengths</h3>
            <ul>{data.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </>
        )}
        <h3>Matched skills</h3>
        <Chips items={data.matchedSkills} cls="green" />
        <h3>Missing skills</h3>
        <Chips items={data.missingSkills} cls="red" />
        <h3>Keywords to add</h3>
        <Chips items={data.suggestedKeywords} cls="blue" />
      </div>

      {/* Gaps */}
      {data.gaps?.length > 0 && (
        <div className="card">
          <h3>How to fill your gaps</h3>
          {data.gaps.map((g, i) => (
            <div key={i} className="gap">
              <strong>{g.skill}</strong>
              <span className={`tag ${g.priority?.toLowerCase()}`}>{g.priority}</span>
              {g.timeNeeded && <span className="muted"> · {g.timeNeeded}</span>}
              {g.whyItMatters && <p><b>Why it matters:</b> {g.whyItMatters}</p>}
              {g.projectIdea && <p><b>Build this:</b> {g.projectIdea}</p>}
              {g.learnWith && <p><b>Learn with:</b> {g.learnWith}</p>}
              {g.howToLearn && <p>{g.howToLearn}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Rewritten bullets */}
      {data.rewrittenBullets?.length > 0 && (
        <div className="card">
          <h3>Stronger CV bullets (copy and use)</h3>
          {data.rewrittenBullets.map((b, i) => (
            <div key={i} className="bullet">
              <p className="old"><strong>Before:</strong> {b.original}</p>
              <p className="new"><strong>After:</strong> {b.improved}</p>
              <button className="small blue-btn no-print" onClick={() => copy(b.improved, i)}>
                {copiedIndex === i ? "Copied!" : "Copy"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ATS */}
      {data.atsIssues?.length > 0 && (
        <div className="card">
          <h3>ATS problems to fix</h3>
          <ul>{data.atsIssues.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}

      {/* Improvements */}
      {data.improvements?.length > 0 && (
        <div className="card">
          <h3>How to improve your resume</h3>
          <ul>{data.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}

      {/* 4-week plan */}
      {data.roadmap?.length > 0 && (
        <div className="card">
          <h3>4-week plan</h3>
          {data.roadmap.map((r, i) => (
            <div key={i} className="week">
              <strong>{r.week}{r.goal ? `: ${r.goal}` : ""}</strong>
              {r.tasks?.length > 0 && (
                <ul>{r.tasks.map((t, j) => <li key={j}>{t}</li>)}</ul>
              )}
              {r.task && <p>{r.task}</p>}
              {r.deliverable && (
                <p className="deliverable"><b>Add to your CV:</b> {r.deliverable}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Interview questions */}
      {data.interviewQuestions?.length > 0 && (
        <div className="card">
          <h3>Likely interview questions</h3>
          {data.interviewQuestions.map((q, i) => (
            <div key={i} className="gap">
              {q.type && <span className="tag medium">{q.type}</span>}
              <p><strong>{q.question || q}</strong></p>
              {q.tip && <p><b>How to answer:</b> {q.tip}</p>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}