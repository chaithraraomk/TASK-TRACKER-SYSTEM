async function loadReport() {
  const start = document.getElementById("startDate").value;
  const end = document.getElementById("endDate").value;

  if (!start || !end) {
    alert("Please select date range");
    return;
  }

  try {
    const res = await fetch(
      `http://localhost:3000/api/manager/work-hours?start=${start}&end=${end}`
    );

    const data = await res.json();

    const tbody = document.getElementById("reportBody");
    tbody.innerHTML = "";

    if (!data || data.length === 0) {
      tbody.innerHTML = `<tr><td colspan="3">No data</td></tr>`;
      return;
    }

    data.forEach(row => {
      tbody.innerHTML += `
        <tr>
          <td>${row.employee}</td>
          <td>${row.role}</td>
          <td>${row.workingHours} hrs</td>
        </tr>
      `;
    });
  } catch (err) {
    console.error("Frontend fetch error:", err);
    alert("Failed to load report");
  }
}
