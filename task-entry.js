const userid = localStorage.getItem('userid');
const role = localStorage.getItem('role');
const name = localStorage.getItem('name');

// Access control
if (!['developer', 'teamleader'].includes(role)) {
  alert('Access denied');
  window.location.href = 'index.html';
}

// Load tasks
fetch('http://localhost:3000/tasks')
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      const taskSelect = document.getElementById('task');
      data.tasks.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.tasks;
        taskSelect.appendChild(opt);
      });
    }
  });

// Submit entry
document.getElementById('taskEntryForm').addEventListener('submit', e => {
  e.preventDefault();

  const completed = document.getElementById('completed').checked;
  

  fetch('http://localhost:3000/task-entry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userid,
      role,
      date: document.getElementById('date').value,
      task_id: document.getElementById('task').value,
      description: document.getElementById('description').value,
      timespent: document.getElementById('timespent').value,
      completed
    })
  })
  .then(res => res.json())
  .then(data => {
    alert(data.message);

    if (data.success) {

      // 🔥 IMPORTANT PART (YOU ASKED FOR THIS)
      if (completed && role === 'developer') {
        fetch('http://localhost:3000/tl-assignment/complete', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userid })
        });
      }

      e.target.reset();
    }
  });
});
