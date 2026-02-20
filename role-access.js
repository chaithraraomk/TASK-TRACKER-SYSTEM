document.addEventListener("DOMContentLoaded", () => {
  const role = localStorage.getItem("role");
  const page = window.location.pathname;

  // PAGE LEVEL ACCESS (redirect only if wrong role)
  if (page.includes("manager-dashboard.html") && role !== "manager") {
    alert("Access denied");
    window.location.href = "index.html";
    return;
  }

  if (page.includes("tl-dashboard.html") && role !== "teamleader") {
    alert("Access denied");
    window.location.href = "index.html";
    return;
  }

  if (page.includes("dev-dashboard.html") && role !== "developer") {
    alert("Access denied");
    window.location.href = "index.html";
    return;
  }

  if (page.includes("register.html") && role !== "admin") {
    alert("Admin only");
    window.location.href = "index.html";
    return;
  }

  // BUTTON VISIBILITY (AFTER PAGE LOAD)
  document.querySelectorAll("[data-role]").forEach(btn => {
    const allowedRoles = btn.dataset.role.split(",");
    if (!allowedRoles.includes(role)) {
      btn.style.display = "none";
    }
  });
});
