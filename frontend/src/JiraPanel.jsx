import { useState, useEffect, useMemo } from "react";
import { getJiraIssues } from "./api";
import SummaryPie from "./PieChart";

const statusColor = {
  "Done": "#2ecc71",
  "In Progress": "#3498db",
  "To Do": "#95a5a6",
};

function JiraPanel() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [groupBy, setGroupBy] = useState("none");
  const [filterAssignee, setFilterAssignee] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterEpic, setFilterEpic] = useState("all");

  useEffect(() => { loadIssues(); }, []);

  async function loadIssues() {
    setLoading(true);
    setError(null);
    try {
      const res = await getJiraIssues(50);
      setIssues(res.data);
    } catch {
      setError("No se pudo conectar con Jira");
    } finally {
      setLoading(false);
    }
  }

  const assignees = useMemo(() => [...new Set(issues.map((i) => i.assignee || "Sin asignar"))].sort(), [issues]);
  const statuses = useMemo(() => [...new Set(issues.map((i) => i.status))].sort(), [issues]);
  const epics = useMemo(() => [...new Set(issues.map((i) => i.epic || "Sin épica"))].sort(), [issues]);

  const filtered = useMemo(() => {
    return issues.filter((i) => {
      const matchAssignee = filterAssignee === "all" || (i.assignee || "Sin asignar") === filterAssignee;
      const matchStatus = filterStatus === "all" || i.status === filterStatus;
      const matchEpic = filterEpic === "all" || (i.epic || "Sin épica") === filterEpic;
      return matchAssignee && matchStatus && matchEpic;
    });
  }, [issues, filterAssignee, filterStatus, filterEpic]);

  const grouped = useMemo(() => {
    if (groupBy === "none") return { "Todos": filtered };
    const map = {};
    filtered.forEach((issue) => {
      const key = groupBy === "assignee" ? (issue.assignee || "Sin asignar")
        : groupBy === "epic" ? (issue.epic || "Sin épica")
        : issue.status;
      if (!map[key]) map[key] = [];
      map[key].push(issue);
    });
    return map;
  }, [filtered, groupBy]);

  const summaryByStatus = useMemo(() => {
    const map = {};
    issues.forEach((i) => { map[i.status] = (map[i.status] || 0) + 1; });
    return map;
  }, [issues]);

  const summaryByAssignee = useMemo(() => {
    const map = {};
    issues.forEach((i) => { map[i.assignee || "Sin asignar"] = (map[i.assignee || "Sin asignar"] || 0) + 1; });
    return map;
  }, [issues]);

  const summaryByEpic = useMemo(() => {
    const map = {};
    issues.forEach((i) => { map[i.epic || "Sin épica"] = (map[i.epic || "Sin épica"] || 0) + 1; });
    return map;
  }, [issues]);

  if (loading) return <p className="empty-state">Cargando issues de Jira...</p>;
  if (error) return <p className="empty-state" style={{ color: "#e63946" }}>{error}</p>;

  return (
    <div className="jira-panel">
      <div className="jira-header">
        <h2>🔗 Jira — DTA</h2>
        <button className="btn-refresh" onClick={loadIssues} aria-label="Recargar issues">↻</button>
      </div>

      <div className="jira-charts">
        <SummaryPie title="Por Estado" data={summaryByStatus} />
        <SummaryPie title="Por Asignado" data={summaryByAssignee} />
        <SummaryPie title="Por Épica" data={summaryByEpic} />
      </div>

      <div className="jira-filters">
        <label>
          Asignado:
          <select value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)}>
            <option value="all">Todos</option>
            {assignees.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label>
          Estado:
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">Todos</option>
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Épica:
          <select value={filterEpic} onChange={(e) => setFilterEpic(e.target.value)}>
            <option value="all">Todas</option>
            {epics.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </label>
        <label>
          Agrupar por:
          <select value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
            <option value="none">Sin agrupar</option>
            <option value="assignee">Asignado</option>
            <option value="status">Estado</option>
            <option value="epic">Épica</option>
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <p className="empty-state">No hay issues con estos filtros</p>
      ) : (
        Object.entries(grouped).map(([group, items]) => (
          <div key={group} className="jira-group">
            {groupBy !== "none" && <h3 className="jira-group-title">{group} ({items.length})</h3>}
            <ul className="task-list">
              {items.map((issue) => (
                <li key={issue.key} className="task-item jira-item">
                  <a className="jira-key" href={`${import.meta.env.VITE_JIRA_URL || "https://capsula.atlassian.net"}/browse/${issue.key}`} target="_blank" rel="noopener noreferrer">{issue.key}</a>
                  <span className="task-title">{issue.summary}</span>
                  {groupBy !== "epic" && issue.epic && (
                    <span className="jira-epic-tag">{issue.epic}</span>
                  )}
                  {groupBy !== "assignee" && (
                    <span className="jira-assignee">{issue.assignee || "—"}</span>
                  )}
                  <span className="jira-status" style={{ background: statusColor[issue.status] || "#95a5a6" }}>
                    {issue.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}

export default JiraPanel;
