async function loadReport() {
  const date = document.getElementById('reportDate').value;

  if (!date) {
    alert("Select a date");
    return;
  }

  const res = await fetch(
    `http://localhost:3000/manager/report?date=${date}`
  );

  const data = await res.json();
  const tbody = document.getElementById("reportBody");

  tbody.innerHTML = "";

  if (!data.success || data.data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5">No data</td></tr>`;
    return;
  }

  data.data.forEach(emp => {
    tbody.innerHTML += `
      <tr>
        <td>${emp.name}</td>
        <td>${emp.role}</td>
        <td>${emp.totalHours}</td>
        <td>${emp.completedTasks}</td>
        <td>${emp.pendingTasks}</td>
      </tr>
    `;
  });
}
