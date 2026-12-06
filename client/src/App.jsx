import { Routes, Route, Navigate, NavLink, useNavigate } from "react-router-dom";
import Auth from "./pages/Auth";
import Analyze from "./pages/Analyze";
import History from "./pages/History";

function Protected({ children }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

export default function App() {
  const navigate = useNavigate();
  const loggedIn = !!localStorage.getItem("token");
  const name = localStorage.getItem("name");

  const logout = () => {
    localStorage.clear();
    navigate("/login");
    window.location.reload();
  };

  return (
    <>
      <nav className="nav">
        <span className="brand"><span className="mark">Resume</span>AI</span>
        {loggedIn && (
          <div className="nav-links">
            {name && <span className="hello">Hi, {name.split(" ")[0]}</span>}
            <NavLink to="/" end>Analyze</NavLink>
            <NavLink to="/history">History</NavLink>
            <button className="ghost" onClick={logout}>Log out</button>
          </div>
        )}
      </nav>
      <main className="container">
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/" element={<Protected><Analyze /></Protected>} />
          <Route path="/history" element={<Protected><History /></Protected>} />
        </Routes>
      </main>
    </>
  );
}