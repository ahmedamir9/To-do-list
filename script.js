document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const taskInput = document.getElementById("task-input");
  const categorySelect = document.getElementById("category-select");
  const typeSelect = document.getElementById("type-select");
  const prioritySelect = document.getElementById("priority-select");
  const dateInput = document.getElementById("date-input");
  const addBtn = document.getElementById("add-btn");
  const taskList = document.getElementById("task-list");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const totalCount = document.getElementById("total-tasks");
  const completedCount = document.getElementById("completed-tasks");
  const pendingCount = document.getElementById("pending-tasks");

  // Modal Elements
  const modal = document.getElementById("edit-modal");
  const closeModal = document.querySelector(".close-modal");
  const saveEditBtn = document.getElementById("save-edit-btn");
  const editIdInput = document.getElementById("edit-task-id");
  const editText = document.getElementById("edit-task-text");
  const editCategory = document.getElementById("edit-category");
  const editType = document.getElementById("edit-type");
  const editPriority = document.getElementById("edit-priority");
  const editDate = document.getElementById("edit-date");

  // State
  let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
  let currentFilter = "all";

  // Initialization
  function init() {
    renderTasks();
    updateStats();
    setupTheme();
  }

  // Theme Management
  function setupTheme() {
    const savedTheme = localStorage.getItem("theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeIcon(savedTheme);
  }

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    updateThemeIcon(newTheme);
  }

  function updateThemeIcon(theme) {
    themeToggle.innerHTML =
      theme === "dark"
        ? '<i class="fa-solid fa-moon"></i>'
        : '<i class="fa-solid fa-sun"></i>';
  }

  themeToggle.addEventListener("click", toggleTheme);

  // Task Management
  function createTask() {
    const text = taskInput.value.trim();
    if (!text) return;

    const newTask = {
      id: Date.now(),
      text: text,
      category: categorySelect.value,
      type: typeSelect.value,
      priority: prioritySelect.value,
      date: dateInput.value,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
    updateStats();
    resetInputs();
  }

  function resetInputs() {
    taskInput.value = "";
    dateInput.value = "";
    prioritySelect.value = "Medium";
  }

  function deleteTask(id) {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    renderTasks();
    updateStats();
  }

  function toggleComplete(id) {
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      saveTasks();
      renderTasks();
      updateStats();
    }
  }

  function editTask(id) {
    const task = tasks.find((t) => t.id === id);
    if (task) {
      editIdInput.value = task.id;
      editText.value = task.text;
      editCategory.value = task.category;
      editType.value = task.type || "Task";
      editPriority.value = task.priority;
      editDate.value = task.date;

      modal.classList.add("active");
    }
  }

  function saveEditedTask() {
    const id = parseInt(editIdInput.value);
    const task = tasks.find((t) => t.id === id);

    if (task && editText.value.trim()) {
      task.text = editText.value.trim();
      task.category = editCategory.value;
      task.type = editType.value;
      task.priority = editPriority.value;
      task.date = editDate.value;

      saveTasks();
      renderTasks();
      modal.classList.remove("active");
    }
  }

  function saveTasks() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }

  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;

    totalCount.innerText = total;
    completedCount.innerText = completed;
    pendingCount.innerText = pending;
  }

  // Rendering
  function renderTasks() {
    taskList.innerHTML = "";

    let filteredTasks = tasks;
    if (currentFilter === "active") {
      filteredTasks = tasks.filter((t) => !t.completed);
    } else if (currentFilter === "completed") {
      filteredTasks = tasks.filter((t) => t.completed);
    }

    if (filteredTasks.length === 0) {
      taskList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-clipboard-list"></i>
                    <p>No tasks found.</p>
                </div>
            `;
      return;
    }

    filteredTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item ${task.completed ? "completed" : ""}`;
      li.draggable = true;
      li.dataset.id = task.id;

      const dateDisplay = task.date
        ? `<span class="date"><i class="fa-regular fa-clock"></i> ${new Date(
            task.date
          ).toLocaleDateString()}</span>`
        : "";

      li.innerHTML = `
                <div class="task-left">
                    <div class="custom-checkbox ${
                      task.completed ? "checked" : ""
                    }" onclick="window.triggerComplete(${task.id})">
                        <i class="fa-solid fa-check"></i>
                    </div>
                    <div class="task-content">
                        <div class="task-text">${escapeHtml(task.text)}</div>
                        <div class="task-meta">
                            <span class="tag tag-${task.category.toLowerCase()}">${
        task.category
      }</span>
                            <span class="type-badge"><i class="${getTypeIcon(
                              task.type
                            )}"></i> ${task.type || "Task"}</span>
                            <span class="priority-indicator priority-${task.priority.toLowerCase()}" title="${
        task.priority
      }"></span>
                            ${dateDisplay}
                        </div>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="action-btn" onclick="window.triggerEdit(${
                      task.id
                    })"><i class="fa-solid fa-pen"></i></button>
                    <button class="action-btn delete-btn" onclick="window.triggerDelete(${
                      task.id
                    })"><i class="fa-solid fa-trash"></i></button>
                    <button class="action-btn drag-handle"><i class="fa-solid fa-grip-vertical"></i></button>
                </div>
            `;

      // Drag Events
      li.addEventListener("dragstart", handleDragStart);
      li.addEventListener("dragover", handleDragOver);
      li.addEventListener("drop", handleDrop);
      li.addEventListener("dragend", handleDragEnd);

      taskList.appendChild(li);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function getTypeIcon(type) {
    switch (type) {
      case "Event":
        return "fa-solid fa-calendar-day";
      case "Reminder":
        return "fa-solid fa-bell";
      case "Goal":
        return "fa-solid fa-bullseye";
      default:
        return "fa-solid fa-check-circle";
    }
  }

  // Event Listeners
  addBtn.addEventListener("click", createTask);
  taskInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") createTask();
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  closeModal.addEventListener("click", () => modal.classList.remove("active"));
  saveEditBtn.addEventListener("click", saveEditedTask);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.remove("active");
  });

  // Global Expose for inline onclicks (cleaner than adding listeners to every item dynamically)
  window.triggerComplete = toggleComplete;
  window.triggerDelete = deleteTask;
  window.triggerEdit = editTask;

  // Drag and Drop Logic
  let draggedItem = null;

  function handleDragStart(e) {
    draggedItem = this;
    this.style.opacity = "0.4";
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    return false;
  }

  function handleDragEnd() {
    this.style.opacity = "1";
    draggedItem = null;
  }

  function handleDrop(e) {
    e.preventDefault();
    if (draggedItem !== this) {
      // Reorder in array
      const draggedId = parseInt(draggedItem.dataset.id);
      const droppedId = parseInt(this.dataset.id);

      const draggedIndex = tasks.findIndex((t) => t.id === draggedId);
      const droppedIndex = tasks.findIndex((t) => t.id === droppedId);

      if (draggedIndex > -1 && droppedIndex > -1) {
        const [removed] = tasks.splice(draggedIndex, 1);
        tasks.splice(droppedIndex, 0, removed);
        saveTasks();
        renderTasks();
      }
    }
  }

  init();
});
