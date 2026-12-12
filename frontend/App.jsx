import { useState } from "react";
import "./App.css";

function App() {
  const [page, setPage] = useState("Overview");

  const [hazards, setHazards] = useState([
    { id: 1, location: "Gokul Road, Hubballi", type: "Flooded Road", status: "Pending" },
    { id: 2, location: "Unkal Lake Area", type: "Waterlogging", status: "Pending" },
    { id: 3, location: "Vidyanagar", type: "Road Blockage", status: "Verified" }
  ]);

  const [requests, setRequests] = useState([
    { id: 101, name: "Ramesh", location: "Gokul Road", emergency: "Trapped in building", status: "Pending" },
    { id: 102, name: "Priya", location: "Unkal", emergency: "Medical assistance", status: "Assigned" },
    { id: 103, name: "Suresh", location: "Vidyanagar", emergency: "Need evacuation", status: "Pending" }
  ]);

  const shelters = [
    { name: "Government School, Hubballi", beds: 45, capacity: 100, status: "Available" },
    { name: "Community Hall, Unkal", beds: 0, capacity: 80, status: "Full" },
    { name: "JCET Relief Centre", beds: 30, capacity: 60, status: "Available" }
  ];

  const teams = ["Rescue Team Alpha", "Rescue Team Bravo", "Medical Team"];

  function updateHazard(id, status) {
    setHazards(hazards.map(h =>
      h.id === id ? { ...h, status } : h
    ));
  }

  function assignRequest(id) {
    setRequests(requests.map(r =>
      r.id === id ? { ...r, status: "Assigned" } : r
    ));
  }

  const menu = ["Overview", "Hazard Reports", "SOS Requests", "Shelters", "Rescue Teams"];

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <h2>🌊 FloodGuard</h2>
        <p className="side-label">ADMIN PANEL</p>

        {menu.map(item => (
          <button
            key={item}
            className={page === item ? "active" : ""}
            onClick={() => setPage(item)}
          >
            {item}
          </button>
        ))}

        <div className="sidebar-bottom">
          <p>Disaster Relief System</p>
          <small>Admin Control Centre</small>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <h1>{page}</h1>
            <p>Disaster Relief & Rescue Coordination System</p>
          </div>
          <span className="admin">🛡️ Administrator</span>
        </header>

        {page === "Overview" && (
          <>
            <h2 className="section-title">Emergency Overview</h2>

            <div className="stats">
              <div className="stat">
                <span>🚨</span>
                <h3>{requests.length}</h3>
                <p>Total SOS Requests</p>
              </div>
              <div className="stat">
                <span>⚠️</span>
                <h3>{hazards.filter(h => h.status === "Pending").length}</h3>
                <p>Pending Hazards</p>
              </div>
              <div className="stat">
                <span>🚑</span>
                <h3>{requests.filter(r => r.status === "Assigned").length}</h3>
                <p>Assigned Rescues</p>
              </div>
              <div className="stat">
                <span>🏠</span>
                <h3>{shelters.filter(s => s.status === "Available").length}</h3>
                <p>Available Shelters</p>
              </div>
            </div>

            <div className="panel">
              <h2>Recent Emergency Requests</h2>
              {requests.map(r => (
                <div className="list-item" key={r.id}>
                  <div>
                    <strong>{r.name}</strong>
                    <p>{r.emergency} – {r.location}</p>
                  </div>
                  <span className="status">{r.status}</span>
                </div>
              ))}
            </div>

            <div className="panel">
              <h2>System Information</h2>
              <p>FloodGuard coordinates hazard verification, emergency requests, shelter availability and rescue operations.</p>
              <p className="demo-note">Demo mode: displayed records are sample data.</p>
            </div>
          </>
        )}

        {page === "Hazard Reports" && (
          <div className="panel">
            <h2>Citizen Hazard Reports</h2>
            {hazards.map(h => (
              <div className="list-item" key={h.id}>
                <div>
                  <strong>{h.type}</strong>
                  <p>{h.location}</p>
                  <span className="status">{h.status}</span>
                </div>
                {h.status === "Pending" && (
                  <div className="actions">
                    <button className="verify" onClick={() => updateHazard(h.id, "Verified")}>Verify</button>
                    <button className="reject" onClick={() => updateHazard(h.id, "Rejected")}>Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {page === "SOS Requests" && (
          <div className="panel">
            <h2>Emergency Rescue Requests</h2>
            {requests.map(r => (
              <div className="list-item" key={r.id}>
                <div>
                  <strong>{r.name} – {r.emergency}</strong>
                  <p>Location: {r.location}</p>
                  <span className="status">{r.status}</span>
                </div>
                {r.status === "Pending" && (
                  <button className="verify" onClick={() => assignRequest(r.id)}>
                    Assign Team
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {page === "Shelters" && (
          <div className="panel">
            <h2>Relief Shelter Management</h2>
            {shelters.map(s => (
              <div className="list-item" key={s.name}>
                <div>
                  <strong>{s.name}</strong>
                  <p>Available beds: {s.beds} / {s.capacity}</p>
                </div>
                <span className="status">{s.status}</span>
              </div>
            ))}
          </div>
        )}

        {page === "Rescue Teams" && (
          <div className="panel">
            <h2>Available Rescue Teams</h2>
            {teams.map(team => (
              <div className="list-item" key={team}>
                <strong>🚑 {team}</strong>
                <span className="status">Available</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;