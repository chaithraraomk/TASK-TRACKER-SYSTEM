// auth.js – common authentication & logout

const role = localStorage.getItem('role');

// 🔐 Protect pages (skip login & index)
const publicPages = ['index.html', 'login.html'];
const currentPage = location.pathname.split('/').pop();

if (!publicPages.includes(currentPage) && !role) {
  alert('Please login first');
  window.location.href = 'login.html';
}

// 🔓 Logout button
document.addEventListener('DOMContentLoaded', () => {
  const logoutBtn = document.getElementById('logoutBtn');
    updateAuthUI();

  if (logoutBtn && role) {
    logoutBtn.style.display = 'inline-block';

    logoutBtn.addEventListener('click', () => {
      localStorage.clear();
      alert('Logged out successfully');
      updateAuthUI(); 
      window.location.href = 'index.html';
    });
  }
});
function updateAuthUI() {
  const role = localStorage.getItem('role');
  const logoutBtn = document.getElementById('logoutBtn');

  if (!logoutBtn) return;

  if (role) {
    logoutBtn.style.display = 'inline-block';
  } else {
    logoutBtn.style.display = 'none';
  }
}
