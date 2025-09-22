import React, { useState } from "react";

const DEFAULT_DATA = [
  { id: "EMP001", access_level: 2, request_time: "09:15", room: "ServerRoom" },
  { id: "EMP002", access_level: 1, request_time: "09:30", room: "Vault" },
  { id: "EMP003", access_level: 3, request_time: "10:05", room: "ServerRoom" },
  { id: "EMP004", access_level: 3, request_time: "09:45", room: "Vault" },
  { id: "EMP005", access_level: 2, request_time: "08:50", room: "R&D Lab" },
  { id: "EMP006", access_level: 1, request_time: "10:10", room: "R&D Lab" },
  { id: "EMP007", access_level: 2, request_time: "10:18", room: "ServerRoom" },
  { id: "EMP008", access_level: 3, request_time: "09:55", room: "Vault" },
  { id: "EMP001", access_level: 2, request_time: "09:28", room: "ServerRoom" },
  { id: "EMP006", access_level: 1, request_time: "10:15", room: "R&D Lab" }
];

const ROOMS = {
  ServerRoom: { min_level: 2, open: "09:00", close: "11:00", cooldown: 15 },
  Vault: { min_level: 3, open: "09:00", close: "10:00", cooldown: 30 },
  "R&D Lab": { min_level: 1, open: "08:00", close: "12:00", cooldown: 10 },
};

function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function withinWindow(tMin, open, close) {
  const o = timeToMinutes(open),
    c = timeToMinutes(close);
  return tMin >= o && tMin <= c;
}

function simulateAccess(inputData) {
  const data = inputData.map((e, idx) => ({ ...e, __idx: idx }));
  data.forEach((d) => {
    d._timeMin = timeToMinutes(d.request_time);
  });
  data.sort((a, b) => a._timeMin - b._timeMin || a.__idx - b.__idx);

  const lastAccess = {};
  const results = [];

  for (const entry of data) {
    const { id, access_level, request_time, room } = entry;
    const tMin = entry._timeMin;

    if (!ROOMS[room]) {
      results.push({ id, room, request_time, granted: false, reason: `Denied: Unknown room '${room}'` });
      continue;
    }

    const rule = ROOMS[room];
    if (access_level < rule.min_level) {
      results.push({ id, room, request_time, granted: false, reason: `Denied: Below required level (needs ${rule.min_level})` });
      continue;
    }

    if (!withinWindow(tMin, rule.open, rule.close)) {
      results.push({ id, room, request_time, granted: false, reason: `Denied: Room closed (open ${rule.open} - ${rule.close})` });
      continue;
    }

    const emp = lastAccess[id] || {};
    const last = emp[room];
    if (typeof last !== "undefined") {
      const diff = tMin - last;
      if (diff < rule.cooldown) {
        const needed = rule.cooldown - diff;
        results.push({ id, room, request_time, granted: false, reason: `Denied: Cooldown — ${needed} more minute(s)` });
        continue;
      }
    }

    lastAccess[id] = lastAccess[id] || {};
    lastAccess[id][room] = tMin;
    results.push({ id, room, request_time, granted: true, reason: `Access granted to ${room}` });
  }

  results.sort((a, b) => {
    const ai = inputData.findIndex(
      (x) => x.id === a.id && x.room === a.room && x.request_time === a.request_time
    );
    const bi = inputData.findIndex(
      (x) => x.id === b.id && x.room === b.room && x.request_time === b.request_time
    );
    return ai - bi;
  });

  return results;
}


export default function AccessSimulator() {
  const [jsonInput, setJsonInput] = useState(JSON.stringify(DEFAULT_DATA, null, 2));
  const [results, setResults] = useState([]);

  const handleSimulate = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) throw new Error("JSON must be an array");
      const bad = parsed.find(
        (e) => !e.id || typeof e.access_level !== "number" || !e.request_time || !e.room
      );
      if (bad) {
        alert("Each entry must have id, access_level, request_time and room.");
        return;
      }
      setResults(simulateAccess(parsed));
    } catch (err) {
      alert("Invalid JSON input: " + err.message);
    }
  };

  // ✅ New clear handler
  const handleClear = () => {
    setResults([]);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold mb-2">HR — Secure Room Access Simulator</h1>
      <p className="text-gray-600 mb-4">
        Load employee JSON, click <b>Simulate Access</b>, and see results.
      </p>

      <textarea
        value={jsonInput}
        onChange={(e) => setJsonInput(e.target.value)}
        className="w-full h-48 p-2 border rounded mb-4 font-mono text-sm"
      />

      <div className="space-x-2">
        <button
          onClick={handleSimulate}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Simulate Access
        </button>
        {/* ✅ New Clear button */}
        {results.length > 0 && (
          <button
            onClick={handleClear}
            className="bg-gray-500 text-white px-4 py-2 rounded"
          >
            Clear Results
          </button>
        )}
      </div>
      
      {results.length > 0 && (
  <button
    onClick={() => {
      const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "access_results.json";
      link.click();
      URL.revokeObjectURL(url);
    }}
    className="bg-green-600 text-white px-4 py-2 rounded"
  >
    Download Results
  </button>
)}


      {results.length > 0 && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold mb-2">Simulation Results</h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="border p-2">#</th>
                <th className="border p-2">ID</th>
                <th className="border p-2">Room</th>
                <th className="border p-2">Time</th>
                <th className="border p-2">Status</th>
                <th className="border p-2">Reason</th>
              </tr>
            </thead>
             <tbody>
        {results.map((r, i) => (
    <tr
      key={i}
      className={r.granted ? "bg-green-50" : "bg-red-50"}
    >
      <td className="border p-2">{i + 1}</td>
      <td className="border p-2">{r.id}</td>
      <td className="border p-2">{r.room}</td>
      <td className="border p-2">{r.request_time}</td>
      <td
        className={`border p-2 font-bold ${
          r.granted ? "text-green-600" : "text-red-600"
        }`}
      >
        {r.granted ? "Granted" : "Denied"}
      </td>
      <td className="border p-2">{r.reason}</td>
    </tr>
  ))}
</tbody>
          </table>
        </div>
      )}
    </div>
  );
}