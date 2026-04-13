import { useState, useEffect } from "react";
import { getTasks, createTask, updateTask, deleteTask } from "./api";
import JiraPanel from "./JiraPanel";
import "./App.css";

function App() {
  const [tasks, setTasks] = useState([]);
  const [newTitle, setNewTitle] = useState("");

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    const res = await getTasks();
    setTasks(res.data);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await createTask({ title: newTitle.trim() });
    setNewTitle("");
    loadTasks();
  }

  async function handleToggle(task) {
    await updateTask(task.id, { completed: !task.completed });
    loadTasks();
  }

  async function handleDelete(id) {
    await deleteTask(id);
    loadTasks();
  }

  return (
    <div className="app">
      <h1>📋 Gestor de Tareas</h1>

      <form className="task-form" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="Nueva tarea..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          aria-label="Título de la nueva tarea"
        />
        <button type="submit">Agregar</button>
      </form>

      {tasks.length === 0 ? (
        <p className="empty-state">No hay tareas aún. ¡Agrega una!</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task.id} className={`task-item ${task.completed ? "completed" : ""}`}>
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => handleToggle(task)}
                aria-label={`Marcar "${task.title}" como ${task.completed ? "pendiente" : "completada"}`}
              />
              <span className="task-title">{task.title}</span>
              <button className="btn-delete" onClick={() => handleDelete(task.id)} aria-label={`Eliminar "${task.title}"`}>
                🗑️
              </button>
            </li>
          ))}
        </ul>
      )}

      <JiraPanel />
    </div>
  );
}

export default App;
