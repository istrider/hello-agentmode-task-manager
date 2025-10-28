// DOM Elements
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskDueInput = document.getElementById('task-due');
const taskList = document.getElementById('task-list');
const tasksCount = document.getElementById('tasks-count');
const nextDueEl = document.getElementById('next-due');
const overdueCountEl = document.getElementById('overdue-count');
const clearCompletedBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter-btn');

// Task management
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    updateAllCounts();
});

taskForm.addEventListener('submit', addTask);
clearCompletedBtn.addEventListener('click', clearCompletedTasks);

filterButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        filterButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentFilter = e.target.dataset.filter;
        renderTasks();
    });
});

// Functions
function addTask(e) {
    e.preventDefault();
    
    const taskText = taskInput.value.trim();
    if (!taskText) return;

    // Read due date (ISO string) if provided
    const dueValue = taskDueInput.value ? new Date(taskDueInput.value).toISOString() : null;

    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString(),
        dueDate: dueValue
    };

    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
    updateAllCounts();

    taskInput.value = '';
    taskDueInput.value = '';
    taskInput.focus();
}

function deleteTask(taskId) {
    tasks = tasks.filter(task => task.id !== taskId);
    saveTasks();
    renderTasks();
    updateAllCounts();
}

function toggleTask(taskId) {
    tasks = tasks.map(task => 
        task.id === taskId 
            ? { ...task, completed: !task.completed }
            : task
    );
    saveTasks();
    renderTasks();
    updateAllCounts();
}

function clearCompletedTasks() {
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    renderTasks();
    updateAllCounts();
}

function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function getFilteredTasks() {
    switch (currentFilter) {
        case 'active':
            return tasks.filter(task => !task.completed);
        case 'completed':
            return tasks.filter(task => task.completed);
        default:
            return tasks;
    }
}

function updateTasksCount() {
    const activeTasks = tasks.filter(task => !task.completed).length;
    tasksCount.textContent = activeTasks;
}

// Update count and call adjustments (keeps summary consistent)
function updateAllCounts() {
    updateTasksCount();
    applyPostRenderAdjustments();
}

function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    taskList.innerHTML = filteredTasks.map(task => `
        <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                aria-label="${task.completed ? 'Mark task as incomplete' : 'Mark task as complete'}"
            >
            <span class="task-text">${escapeHtml(task.text)}</span>
            ${task.dueDate ? `<time class="task-due" datetime="${task.dueDate}">${formatDate(task.dueDate)}</time>` : ''}
            <button 
                class="delete-btn" 
                aria-label="Delete task"
            >
                ×
            </button>
        </li>
    `).join('');

    // Add event listeners to new elements
    taskList.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            const taskId = Number(e.target.closest('.task-item').dataset.id);
            toggleTask(taskId);
        });
    });

    taskList.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const taskId = Number(e.target.closest('.task-item').dataset.id);
            deleteTask(taskId);
        });
    });

    // After the DOM is updated, apply classes and update summary info
    applyPostRenderAdjustments();
}

// Helper: format ISO date string to a short readable date
function formatDate(isoString) {
    try {
        const dt = new Date(isoString);
        return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (err) {
        return '';
    }
}

// After rendering, apply past-due classes and update summary info
function applyPostRenderAdjustments() {
    const today = new Date();
    // Normalize time for comparison (only date matters)
    today.setHours(0,0,0,0);

    // Mark past-due tasks visually
    document.querySelectorAll('#task-list .task-item').forEach(li => {
        const id = Number(li.dataset.id);
        const task = tasks.find(t => t.id === id);
        if (task && task.dueDate && !task.completed) {
            const due = new Date(task.dueDate);
            due.setHours(0,0,0,0);
            if (due < today) {
                li.classList.add('past-due');
            } else {
                li.classList.remove('past-due');
            }
        } else {
            li.classList.remove('past-due');
        }
    });

    // Update next due and overdue counts
    const upcoming = tasks
        .filter(t => t.dueDate && !t.completed)
        .map(t => ({...t, due: new Date(t.dueDate)}))
        .sort((a,b) => a.due - b.due);

    if (upcoming.length > 0) {
        nextDueEl.textContent = formatDate(upcoming[0].due.toISOString());
    } else {
        nextDueEl.textContent = '—';
    }

    const overdueCount = tasks.filter(t => t.dueDate && !t.completed && (new Date(t.dueDate).setHours(0,0,0,0) < new Date().setHours(0,0,0,0))).length;
    overdueCountEl.textContent = overdueCount;
}

// Utility function to escape HTML and prevent XSS
function escapeHtml(unsafe) {
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}