class TaskManager {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.editingTaskId = null;
        this.draggedElement = null;
        
        this.initializeElements();
        this.bindEvents();
        this.render();
    }

    initializeElements() {
        this.taskInput = document.getElementById('taskInput');
        this.prioritySelect = document.getElementById('prioritySelect');
        this.addTaskBtn = document.getElementById('addTaskBtn');
        this.taskList = document.getElementById('taskList');
        this.emptyState = document.getElementById('emptyState');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.totalTasksEl = document.getElementById('totalTasks');
        this.pendingTasksEl = document.getElementById('pendingTasks');
        this.completedTasksEl = document.getElementById('completedTasks');
        
        // Modal elements
        this.editModal = document.getElementById('editModal');
        this.editTaskInput = document.getElementById('editTaskInput');
        this.editPrioritySelect = document.getElementById('editPrioritySelect');
        this.saveTaskBtn = document.getElementById('saveTaskBtn');
        this.cancelEditBtn = document.getElementById('cancelEditBtn');
        this.closeModalBtn = document.getElementById('closeModal');
    }

    bindEvents() {
        // Add task events
        this.addTaskBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        // Filter events
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.setFilter(e.target.dataset.filter));
        });

        // Modal events
        this.saveTaskBtn.addEventListener('click', () => this.saveEditedTask());
        this.cancelEditBtn.addEventListener('click', () => this.closeModal());
        this.closeModalBtn.addEventListener('click', () => this.closeModal());
        
        // Close modal when clicking outside
        this.editModal.addEventListener('click', (e) => {
            if (e.target === this.editModal) this.closeModal();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    addTask() {
        const text = this.taskInput.value.trim();
        const priority = this.prioritySelect.value;

        if (!text) {
            this.taskInput.focus();
            return;
        }

        const task = {
            id: this.generateId(),
            text: text,
            priority: priority,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.render();
        
        // Clear input
        this.taskInput.value = '';
        this.prioritySelect.value = 'medium';
        this.taskInput.focus();

        // Show success animation
        this.showNotification('Task added successfully!', 'success');
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.render();
            
            const message = task.completed ? 'Task completed!' : 'Task reopened!';
            this.showNotification(message, 'success');
        }
    }

    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== id);
            this.saveTasks();
            this.render();
            this.showNotification('Task deleted!', 'error');
        }
    }

    editTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            this.editingTaskId = id;
            this.editTaskInput.value = task.text;
            this.editPrioritySelect.value = task.priority;
            this.editModal.style.display = 'block';
            this.editTaskInput.focus();
        }
    }

    saveEditedTask() {
        const text = this.editTaskInput.value.trim();
        const priority = this.editPrioritySelect.value;

        if (!text) {
            this.editTaskInput.focus();
            return;
        }

        const task = this.tasks.find(t => t.id === this.editingTaskId);
        if (task) {
            task.text = text;
            task.priority = priority;
            this.saveTasks();
            this.render();
            this.closeModal();
            this.showNotification('Task updated!', 'success');
        }
    }

    closeModal() {
        this.editModal.style.display = 'none';
        this.editingTaskId = null;
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update active filter button
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.render();
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'completed':
                return this.tasks.filter(t => t.completed);
            case 'pending':
                return this.tasks.filter(t => !t.completed);
            case 'high':
                return this.tasks.filter(t => t.priority === 'high');
            default:
                return this.tasks;
        }
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;

        this.totalTasksEl.textContent = total;
        this.pendingTasksEl.textContent = pending;
        this.completedTasksEl.textContent = completed;
    }

    createTaskElement(task) {
        const taskEl = document.createElement('div');
        taskEl.className = `task-item ${task.completed ? 'completed' : ''}`;
        taskEl.draggable = true;
        taskEl.dataset.taskId = task.id;

        taskEl.innerHTML = `
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
            <div class="task-content">
                <span class="task-text">${this.escapeHtml(task.text)}</span>
                <span class="priority-badge priority-${task.priority}">${task.priority}</span>
            </div>
            <div class="task-actions">
                <button class="action-btn edit-btn" title="Edit task">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" title="Delete task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        // Bind events
        const checkbox = taskEl.querySelector('.task-checkbox');
        const editBtn = taskEl.querySelector('.edit-btn');
        const deleteBtn = taskEl.querySelector('.delete-btn');

        checkbox.addEventListener('change', () => this.toggleTask(task.id));
        editBtn.addEventListener('click', () => this.editTask(task.id));
        deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

        // Drag and drop events
        taskEl.addEventListener('dragstart', (e) => this.handleDragStart(e, task.id));
        taskEl.addEventListener('dragover', (e) => this.handleDragOver(e));
        taskEl.addEventListener('drop', (e) => this.handleDrop(e, task.id));
        taskEl.addEventListener('dragend', () => this.handleDragEnd());

        return taskEl;
    }

    handleDragStart(e, taskId) {
        this.draggedElement = e.target;
        e.target.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', taskId);
    }

    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        
        const taskItem = e.target.closest('.task-item');
        if (taskItem && taskItem !== this.draggedElement) {
            taskItem.classList.add('drag-over');
        }
    }

    handleDrop(e, targetTaskId) {
        e.preventDefault();
        
        const draggedTaskId = e.dataTransfer.getData('text/html');
        const taskItem = e.target.closest('.task-item');
        
        if (taskItem) {
            taskItem.classList.remove('drag-over');
        }

        if (draggedTaskId !== targetTaskId) {
            this.reorderTasks(draggedTaskId, targetTaskId);
        }
    }

    handleDragEnd() {
        if (this.draggedElement) {
            this.draggedElement.classList.remove('dragging');
            this.draggedElement = null;
        }
        
        // Remove all drag-over classes
        document.querySelectorAll('.drag-over').forEach(el => {
            el.classList.remove('drag-over');
        });
    }

    reorderTasks(draggedId, targetId) {
        const draggedIndex = this.tasks.findIndex(t => t.id === draggedId);
        const targetIndex = this.tasks.findIndex(t => t.id === targetId);

        if (draggedIndex !== -1 && targetIndex !== -1) {
            const draggedTask = this.tasks.splice(draggedIndex, 1)[0];
            this.tasks.splice(targetIndex, 0, draggedTask);
            
            this.saveTasks();
            this.render();
            this.showNotification('Tasks reordered!', 'success');
        }
    }

    render() {
        const filteredTasks = this.getFilteredTasks();
        
        // Clear task list
        this.taskList.innerHTML = '';
        
        if (filteredTasks.length === 0) {
            this.emptyState.style.display = 'block';
            this.taskList.style.display = 'none';
        } else {
            this.emptyState.style.display = 'none';
            this.taskList.style.display = 'block';
            
            filteredTasks.forEach(task => {
                const taskEl = this.createTaskElement(task);
                this.taskList.appendChild(taskEl);
            });
        }
        
        this.updateStats();
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#17a2b8'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1001;
            transform: translateX(400px);
            transition: transform 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    saveTasks() {
        try {
            localStorage.setItem('taskmaster-tasks', JSON.stringify(this.tasks));
        } catch (error) {
            console.error('Failed to save tasks:', error);
            this.showNotification('Failed to save tasks!', 'error');
        }
    }

    loadTasks() {
        try {
            const saved = localStorage.getItem('taskmaster-tasks');
            return saved ? JSON.parse(saved) : this.getDefaultTasks();
        } catch (error) {
            console.error('Failed to load tasks:', error);
            return this.getDefaultTasks();
        }
    }

    getDefaultTasks() {
        return [
            {
                id: 'demo-1',
                text: 'Welcome to TaskMaster! Click the checkbox to mark this task as complete.',
                priority: 'high',
                completed: false,
                createdAt: new Date().toISOString()
            },
            {
                id: 'demo-2',
                text: 'Try editing this task by clicking the edit button.',
                priority: 'medium',
                completed: false,
                createdAt: new Date().toISOString()
            },
            {
                id: 'demo-3',
                text: 'Drag and drop tasks to reorder them.',
                priority: 'low',
                completed: false,
                createdAt: new Date().toISOString()
            },
            {
                id: 'demo-4',
                text: 'This task is already completed - great job!',
                priority: 'medium',
                completed: true,
                createdAt: new Date().toISOString()
            }
        ];
    }

    // Public method to clear all tasks (for demo purposes)
    clearAllTasks() {
        if (confirm('Are you sure you want to delete all tasks? This cannot be undone.')) {
            this.tasks = [];
            this.saveTasks();
            this.render();
            this.showNotification('All tasks cleared!', 'success');
        }
    }

    // Public method to add sample tasks
    addSampleTasks() {
        const sampleTasks = [
            { text: 'Review project proposal', priority: 'high' },
            { text: 'Call client about meeting', priority: 'high' },
            { text: 'Update website content', priority: 'medium' },
            { text: 'Organize desk workspace', priority: 'low' },
            { text: 'Plan weekend activities', priority: 'low' }
        ];

        sampleTasks.forEach(taskData => {
            const task = {
                id: this.generateId(),
                text: taskData.text,
                priority: taskData.priority,
                completed: false,
                createdAt: new Date().toISOString()
            };
            this.tasks.unshift(task);
        });

        this.saveTasks();
        this.render();
        this.showNotification('Sample tasks added!', 'success');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
    
    // Add keyboard shortcuts info to console
    console.log('🎯 TaskMaster Keyboard Shortcuts:');
    console.log('• Enter: Add new task');
    console.log('• Escape: Close modal');
    console.log('');
    console.log('🔧 Developer Commands:');
    console.log('• taskManager.clearAllTasks() - Clear all tasks');
    console.log('• taskManager.addSampleTasks() - Add sample tasks');
});

// Add some helpful developer tools
window.TaskMasterDevTools = {
    clearAllTasks: () => window.taskManager?.clearAllTasks(),
    addSampleTasks: () => window.taskManager?.addSampleTasks(),
    exportTasks: () => {
        const tasks = window.taskManager?.tasks || [];
        const dataStr = JSON.stringify(tasks, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'taskmaster-backup.json';
        link.click();
        URL.revokeObjectURL(url);
    }
};
