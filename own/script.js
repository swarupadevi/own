/* =========================================================
   Student Task Manager
   Plain JavaScript. Tasks are saved in the browser's LocalStorage.

   How it works:
   1. All tasks live in the "tasks" array.
   2. Every change updates the array, saves it, and calls render().
   3. render() redraws the screen from the array.
   ========================================================= */

const STORAGE_KEY = "studentTaskManager.tasks";
const PRIORITIES = ["High", "Medium", "Low"];

// ----- App state (the information the app remembers while open) -----
let tasks = loadTasks();
let currentFilter = "all";   // "all", "pending", "completed" or "overdue"
let editingId = null;        // id of the task being edited, or null when adding

// ----- Shortcuts to HTML elements -----
const $ = (id) => document.getElementById(id);

const form = $("task-form");
const titleInput = $("title");
const descriptionInput = $("description");
const subjectInput = $("subject");
const dueDateInput = $("due-date");
const priorityInput = $("priority");
const searchInput = $("search");
const sidebar = $("sidebar");
const overlay = $("overlay");
const menuButton = $("menu-button");

/* ---------------- Saving and loading ---------------- */

// Checks that a saved item has everything a task needs.
function isValidTask(task) {
  return Boolean(task) &&
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.description === "string" &&
    typeof task.subject === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate) &&
    PRIORITIES.includes(task.priority) &&
    typeof task.completed === "boolean";
}

// Reads tasks from LocalStorage. Returns an empty list if nothing usable is there.
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved.filter(isValidTask) : [];
  } catch (error) {
    console.warn("Could not load saved tasks:", error);
    return [];
  }
}

// Writes all tasks to LocalStorage. LocalStorage only stores text, so we use JSON.
// Returns true if saving worked.
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.warn("Could not save tasks:", error);
    return false;
  }
}

// Saves, redraws the screen and shows a short message.
function commit(message) {
  const saved = saveTasks();
  render();
  showToast(saved ? message : "Warning: your browser blocked saving. Changes will be lost on refresh.");
}

/* ---------------- Date helpers ---------------- */

// Today's date as "YYYY-MM-DD" in the user's own time zone.
// (toISOString() would use UTC, which can give the wrong day.)
function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// Turns "2026-11-26" into a friendly form such as "26 Nov 2026".
function formatDate(dateText) {
  const [year, month, day] = dateText.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric"
  });
}

// A task is overdue if it is not completed and its due date is before today.
// "YYYY-MM-DD" text can be compared directly with < and >.
function isOverdue(task) {
  return !task.completed && task.dueDate < getToday();
}

/* ---------------- Sorting and filtering ---------------- */

// Order: unfinished first, then earliest due date, then highest priority.
function compareTasks(a, b) {
  if (a.completed !== b.completed) return a.completed ? 1 : -1;
  if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
  return PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
}

// Returns the tasks that match both the selected filter and the search text.
// Overdue tasks are also pending, so they appear under "Pending" too.
function getVisibleTasks() {
  const query = searchInput.value.trim().toLowerCase();

  return tasks
    .filter((task) => {
      if (currentFilter === "pending") return !task.completed;
      if (currentFilter === "completed") return task.completed;
      if (currentFilter === "overdue") return isOverdue(task);
      return true;
    })
    .filter((task) =>
      task.title.toLowerCase().includes(query) ||
      task.subject.toLowerCase().includes(query)
    )
    .sort(compareTasks);
}

/* ---------------- Drawing the screen ---------------- */

// Redraws everything. Called after any change.
function render() {
  renderDashboard();
  renderTaskList();
}

// Updates the counts, progress bars and short lists on the dashboard.
function renderDashboard() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const overdue = tasks.filter(isOverdue).sort(compareTasks);
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  // Greeting based on the time of day
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  $("welcome-title").textContent = `${greeting}, student!`;
  $("today-text").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  let message;
  if (total === 0) message = "Welcome! Add your first task to start planning your studies.";
  else if (overdue.length > 0) message = `Welcome back. Overdue tasks: ${overdue.length}. Try to clear those first.`;
  else if (pending > 0) message = `Welcome back. Pending tasks: ${pending}. You're on track.`;
  else message = "Welcome back. Every task is complete. Great work!";
  $("welcome-message").textContent = message;

  // Number cards
  $("stat-total").textContent = total;
  $("stat-completed").textContent = completed;
  $("stat-pending").textContent = pending;
  $("stat-overdue").textContent = overdue.length;
  $("nav-count").textContent = pending;
  $("nav-count").title = `Pending tasks: ${pending}`;

  // Overall progress bar
  $("progress-percent").textContent = `${percent}%`;
  $("progress-fill").style.width = `${percent}%`;
  $("progress").setAttribute("aria-valuenow", percent);
  $("progress-text").textContent = total === 0
    ? "No tasks yet."
    : `${completed} of ${total} tasks completed.`;

  // Pending tasks split by priority
  PRIORITIES.forEach((priority) => {
    const count = tasks.filter((task) => !task.completed && task.priority === priority).length;
    const key = priority.toLowerCase();
    $(`count-${key}`).textContent = count;
    $(`bar-${key}`).style.width = pending === 0 ? "0%" : `${(count / pending) * 100}%`;
  });

  // Overdue list and the next 5 upcoming tasks
  renderMiniList($("overdue-list"), overdue, "Nothing overdue. Nice!");
  const upcoming = tasks
    .filter((task) => !task.completed && !isOverdue(task))
    .sort(compareTasks)
    .slice(0, 5);
  renderMiniList($("upcoming-list"), upcoming, "No upcoming tasks.");
}

// Fills one of the small dashboard lists.
// textContent is used so that typed text is never treated as HTML.
function renderMiniList(list, items, emptyMessage) {
  list.replaceChildren();

  if (items.length === 0) {
    const item = document.createElement("li");
    item.className = "muted";
    item.textContent = emptyMessage;
    list.append(item);
    return;
  }

  items.forEach((task) => {
    const item = document.createElement("li");

    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = task.title;
    const details = document.createElement("small");
    const when = task.dueDate === getToday() ? "Due today" : `Due ${formatDate(task.dueDate)}`;
    details.textContent = `${task.subject} • ${when}`;
    info.append(name, details);

    const badge = document.createElement("span");
    badge.className = `badge ${task.priority.toLowerCase()}`;
    badge.textContent = task.priority;

    item.append(info, badge);
    list.append(item);
  });
}

// Builds one task card from the <template> in index.html.
function createTaskCard(task) {
  const card = $("task-template").content.firstElementChild.cloneNode(true);
  const overdue = isOverdue(task);

  card.dataset.id = task.id;
  card.classList.toggle("is-completed", task.completed);
  card.classList.toggle("is-overdue", overdue);

  const checkbox = card.querySelector(".task-check");
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as completed`);

  card.querySelector(".task-title").textContent = task.title;

  const description = card.querySelector(".task-description");
  description.textContent = task.description;
  description.hidden = task.description === "";

  card.querySelector(".subject").textContent = task.subject;

  const priority = card.querySelector(".priority");
  priority.textContent = `${task.priority} priority`;
  priority.classList.add(task.priority.toLowerCase());

  const status = card.querySelector(".status");
  const statusText = task.completed ? "Completed" : overdue ? "Overdue" : "Pending";
  status.textContent = statusText;
  status.classList.add(statusText.toLowerCase());

  const dueToday = task.dueDate === getToday();
  card.querySelector(".task-date").textContent =
    dueToday ? "Due today" : `Due ${formatDate(task.dueDate)}`;

  card.querySelector(".edit-button").setAttribute("aria-label", `Edit "${task.title}"`);
  card.querySelector(".delete-button").setAttribute("aria-label", `Delete "${task.title}"`);

  return card;
}

// Shows the filtered and searched tasks, or a helpful message if there are none.
function renderTaskList() {
  const visible = getVisibleTasks();
  const emptyState = $("empty-state");

  $("task-list").replaceChildren(...visible.map(createTaskCard));
  $("result-count").textContent = `Showing ${visible.length} of ${tasks.length} tasks`;

  emptyState.hidden = visible.length > 0;
  if (tasks.length === 0) {
    emptyState.textContent = "You have no tasks yet. Click “New Task” to add one.";
  } else {
    emptyState.textContent = "No tasks match your search or filter.";
  }
}

/* ---------------- Add and edit form ---------------- */

// Empties the form and switches it back to "add" mode.
function resetForm() {
  editingId = null;
  form.reset();
  clearErrors();
  $("form-heading").textContent = "Add a new task";
  $("submit-button").textContent = "Add Task";
}

// Removes red borders and the error message.
function clearErrors() {
  $("form-error").textContent = "";
  form.querySelectorAll(".invalid").forEach((field) => {
    field.classList.remove("invalid");
    field.removeAttribute("aria-invalid");
  });
}

// Checks the required fields. Returns true if everything is filled in correctly.
function validateForm() {
  clearErrors();

  const problems = [];
  if (!titleInput.value.trim()) problems.push([titleInput, "a task title"]);
  if (!subjectInput.value.trim()) problems.push([subjectInput, "a subject name"]);
  // checkValidity() also rejects years outside the min and max set in the HTML
  if (!dueDateInput.value || !dueDateInput.checkValidity()) {
    problems.push([dueDateInput, "a valid due date"]);
  }

  if (problems.length === 0) return true;

  problems.forEach(([field]) => {
    field.classList.add("invalid");
    field.setAttribute("aria-invalid", "true");
  });
  $("form-error").textContent = `Please enter ${problems.map(([, name]) => name).join(", ")}.`;
  problems[0][0].focus();
  return false;
}

// Runs when the form is submitted: adds a new task or saves an edited one.
function handleFormSubmit(event) {
  event.preventDefault(); // stop the page from reloading
  if (!validateForm()) return;

  const details = {
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim(),
    subject: subjectInput.value.trim(),
    dueDate: dueDateInput.value,
    priority: priorityInput.value
  };

  // If the task being edited was deleted in another tab, it is added again.
  const existing = tasks.find((task) => task.id === editingId);
  let message;

  if (existing) {
    Object.assign(existing, details); // copy the new values onto the old task
    message = "Task updated";
  } else {
    tasks.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      ...details,
      completed: false
    });
    message = "Task added";
    // Show all tasks so the new one is visible
    setFilter("all");
    searchInput.value = "";
  }

  resetForm();
  commit(message);
  location.hash = "tasks";
}

// Fills the form with a task's details so it can be edited.
function startEditing(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  resetForm();
  editingId = id;
  titleInput.value = task.title;
  descriptionInput.value = task.description;
  subjectInput.value = task.subject;
  dueDateInput.value = task.dueDate;
  priorityInput.value = task.priority;
  $("form-heading").textContent = "Edit task";
  $("submit-button").textContent = "Save Changes";

  location.hash = "add";
}

/* ---------------- Task actions ---------------- */

// Marks a task as completed, or back to pending.
function toggleTask(id, completed) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  task.completed = completed;
  commit(completed ? "Task completed" : "Task marked as pending");

  // The list was redrawn, so put keyboard focus back on the same checkbox
  const card = document.querySelector(`.task-card[data-id="${CSS.escape(id)}"]`);
  if (card) card.querySelector(".task-check").focus();
}

// Deletes a task after asking the user to confirm.
function deleteTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task || !confirm(`Delete "${task.title}"? This cannot be undone.`)) return;

  tasks = tasks.filter((item) => item.id !== id);
  if (editingId === id) resetForm();
  commit("Task deleted");
}

// Changes the active filter button. The caller redraws the list.
function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll(".filter").forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

/* ---------------- Navigation ---------------- */

// Shows the page named in the address bar (#dashboard, #add or #tasks).
function showView() {
  const requested = location.hash.slice(1);
  const view = ["dashboard", "add", "tasks"].includes(requested) ? requested : "dashboard";

  // Leaving the form while editing cancels the edit
  if (view !== "add" && editingId !== null) resetForm();

  document.querySelectorAll(".view").forEach((section) => {
    section.hidden = section.id !== `view-${view}`;
  });
  document.querySelectorAll(".nav-link").forEach((link) => {
    const active = link.dataset.view === view;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  render(); // refresh dates in case the day has changed
  setMenu(false);
  window.scrollTo(0, 0);
}

// Opens or closes the sidebar on small screens.
function setMenu(open) {
  sidebar.classList.toggle("open", open);
  overlay.classList.toggle("show", open);
  menuButton.setAttribute("aria-expanded", String(open));
}

// Shows a short pop-up message for a few seconds.
let toastTimer;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}

/* ---------------- Event listeners (connect buttons to functions) ---------------- */

form.addEventListener("submit", handleFormSubmit);

$("cancel-button").addEventListener("click", () => {
  const wasEditing = editingId !== null;
  resetForm();
  location.hash = wasEditing ? "tasks" : "dashboard";
});

// "Event delegation": one listener on the list handles the buttons of every card.
$("task-list").addEventListener("click", (event) => {
  const card = event.target.closest(".task-card");
  if (!card) return;
  if (event.target.closest(".edit-button")) startEditing(card.dataset.id);
  if (event.target.closest(".delete-button")) deleteTask(card.dataset.id);
});

$("task-list").addEventListener("change", (event) => {
  if (!event.target.matches(".task-check")) return;
  const card = event.target.closest(".task-card");
  toggleTask(card.dataset.id, event.target.checked);
});

document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    setFilter(button.dataset.filter);
    renderTaskList();
  });
});

searchInput.addEventListener("input", renderTaskList);

menuButton.addEventListener("click", () => setMenu(!sidebar.classList.contains("open")));
overlay.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});
// Close the menu even when the tapped link is the page already showing
document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

window.addEventListener("hashchange", showView);

// Keep several open tabs in step with each other
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    tasks = loadTasks();
    render();
  }
});

// Refresh overdue labels when the user comes back to the tab
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) render();
});

/* ---------------- Start the app ---------------- */
showView();
