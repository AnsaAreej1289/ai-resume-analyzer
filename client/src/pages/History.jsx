import { useEffect, useState } from "react";
import api from "../api";
import Result from "../components/Result";

const scoreClass = (n) => (n >= 70 ? "green" : n >= 40 ? "blue" : "red");

export default function History() {
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/analyze");
      setList(data);
    } catch {
      setError("Could not load your analyses. Try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const open = async (id) => {
    setOpening(true);
    setError("");
    try {
      const { data } = await api.get(`/analyze/${id}`);
      setSelected(data);
      window.scrollTo({ top: 0 });
    } catch {
      setError("Could not open this analysis. Try again.");
    } finally {
      setOpening(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this analysis? This cannot be undone.")) return;
    try {
      await api.delete(`/analyze/${id}`);
      setSelected(null);
      load();
    } catch {
      setError("Could not delete this analysis. Try again.");
    }
  };

  // Full analysis view
  if (selected) {
    return (
      <>
        <div
          className="card no-print"
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
        >
          <button className="ghost" onClick={() => setSelected(null)}>
            ← Back to history
          </button>
          <button className="small" onClick={() => remove(selected._id)}>Delete</button>
        </div>
        <Result data={selected} />
      </>
    );
  }

  // List view
  return (
    <div className="card">
      <h2>Past analyses</h2>
      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}
      {!loading && list.length === 0 && (
        <p>No analyses yet. Run your first analysis from the Analyze page.</p>
      )}
      {list.map((a) => (
        <div
          key={a._id}
          className="row"
          onClick={() => !opening && open(a._id)}
          style={{ cursor: "pointer" }}
        >
          <span>
            <strong>{a.jobTitle || "Untitled"}</strong>
            <span className={`chip ${scoreClass(a.matchScore)}`} style={{ marginLeft: 10 }}>
              {a.matchScore}%
            </span>
            <br />
            <span className="muted">{new Date(a.createdAt).toLocaleDateString()}</span>
          </span>
          <button
            className="small"
            onClick={(e) => {
              e.stopPropagation();
              remove(a._id);
            }}
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}