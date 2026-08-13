let token = localStorage.getItem("bugToken");
let currentBugId = null;
let users = [];
let currentUser = null;

const $ = id => document.getElementById(id);

function headers() {
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${token}`
  };
}

async function api(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { ...headers(), ...(options.headers || {}) } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

async function login(e) {
  e.preventDefault();
  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: $("loginEmail").value, password: $("loginPassword").value })
    });
    token = data.token;
    localStorage.setItem("bugToken", token);
    $("authMessage").textContent = "Login successful";
    currentUser = data.user;
    showApp(data.user);
  } catch (err) { $("authMessage").textContent = err.message; }
}

function showApp(user) {
  $("authSection").classList.add("hidden");
  $("appSection").classList.remove("hidden");
  $("logoutBtn").classList.remove("hidden");
  currentUser = user;
  $("userInfo").textContent = `${user.name} (${user.role})`;
  loadAll();
}

$("loginForm").addEventListener("submit", login);

function showRegister() {
  $("loginBox").classList.add("hidden");
  $("registerBox").classList.remove("hidden");
  $("authMessage").textContent = "";
}

function showLogin() {
  $("registerBox").classList.add("hidden");
  $("loginBox").classList.remove("hidden");
  $("registerMessage").textContent = "";
}

async function register(e) {
  e.preventDefault();

  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim();
  const password = $("registerPassword").value;
  const confirmPassword = $("registerConfirmPassword").value;
  const role = $("registerRole").value;

  if (password !== confirmPassword) {
    $("registerMessage").textContent = "Passwords do not match.";
    return;
  }

  if (password.length < 6) {
    $("registerMessage").textContent = "Password must be at least 6 characters.";
    return;
  }

  try {
    const data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role })
    });

    $("registerMessage").textContent = data.message + " Please login.";
    $("registerForm").reset();

    setTimeout(() => {
      showLogin();
      $("loginEmail").value = email;
    }, 800);
  } catch (err) {
    $("registerMessage").textContent = err.message;
  }
}

$("registerForm").addEventListener("submit", register);
$("logoutBtn").onclick = () => {
  localStorage.removeItem("bugToken");
  location.reload();
};

async function loadAll() {
  try {
    // fetch current user from server when token present
    if (token) {
      try { currentUser = await api('/api/me'); $("userInfo").textContent = `${currentUser.name} (${currentUser.role})`; } catch (e) { /* ignore */ }
    }
    users = await api("/api/users");
    populateUsers();
    await loadBugs();
    await loadStats();
    renderGuide();
    renderRolePortal();
  } catch (err) {
    alert(err.message);
  }
}

function populateUsers() {
  const selects = [$("assignee"), $("detailAssignee")];
  selects.forEach(select => {
    select.innerHTML = `<option value="">Unassigned</option>`;
    users.filter(u => u.role === "developer").forEach(u => {
      select.innerHTML += `<option value="${u.id}">${u.name}</option>`;
    });
  });
}

async function loadBugs() {
  const params = new URLSearchParams({
    search: $("search").value,
    status: $("statusFilter").value,
    priority: $("priorityFilter").value
  });
  const bugs = await api(`/api/bugs?${params}`);
  $("bugs").innerHTML = bugs.length ? bugs.map(b => `
    <div class="bug" onclick="openBug(${b.id})">
      <strong>#${b.id} - ${escapeHtml(b.title)}</strong><br>
      <span class="badge">${b.status}</span>
      <span class="badge">${b.priority}</span>
      <small>Assigned: ${escapeHtml(b.assignee_name || "Unassigned")}</small>
    </div>`).join("") : "<p>No bugs found.</p>";
}

async function loadStats() {
  const s = await api("/api/dashboard/stats");
  $("stats").innerHTML = `
    <div class="stat"><strong>${s.total || 0}</strong>Total</div>
    <div class="stat"><strong>${s.open_count || 0}</strong>Open</div>
    <div class="stat"><strong>${s.progress_count || 0}</strong>In Progress</div>
    <div class="stat"><strong>${s.critical_count || 0}</strong>Critical</div>`;
}

$("bugForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api("/api/bugs", {
      method: "POST",
      body: JSON.stringify({
        title: $("title").value,
        description: $("description").value,
        priority: $("priority").value,
        assigned_to: $("assignee").value || null
      })
    });
    e.target.reset();
    await loadBugs(); await loadStats();
    alert("Bug reported successfully");
  } catch (err) { alert(err.message); }
});

async function openBug(id) {
  currentBugId = id;
  const b = await api(`/api/bugs/${id}`);
  $("detail").classList.remove("hidden");
  $("detailTitle").textContent = `#${b.id} - ${b.title}`;
  $("detailDescription").textContent = b.description;
  $("detailMeta").innerHTML = `
    <p>Reported by: ${escapeHtml(b.reporter_name)} |
    Assigned to: ${escapeHtml(b.assignee_name || "Unassigned")} |
    Created: ${new Date(b.created_at).toLocaleString()}</p>`;
  $("detailStatus").value = b.status;
  $("detailPriority").value = b.priority;
  $("detailAssignee").value = b.assigned_to || "";
  await loadComments(); await loadHistory();
  // show 'Close' button only to testers when bug is fixed
  const closeBtn = $("closeBtn");
  const markFixedBtn = $("markFixedBtn");
  if (currentUser && currentUser.role === 'tester' && b.status === 'Fixed') {
    closeBtn.classList.remove('hidden');
  } else {
    closeBtn.classList.add('hidden');
  }
  // Developer sees Mark Fixed when not already fixed/closed
  if (currentUser && currentUser.role === 'developer' && b.status !== 'Fixed' && b.status !== 'Closed') {
    markFixedBtn.classList.remove('hidden');
  } else {
    markFixedBtn.classList.add('hidden');
  }
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

async function closeBug() {
  if (!currentBugId) return;
  try {
    await api(`/api/bugs/${currentBugId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Closed' })
    });
    await openBug(currentBugId);
    await loadBugs(); await loadStats();
    alert('Bug closed');
  } catch (err) { alert(err.message); }
}

function toggleGuide() {
  const g = $('guide');
  if (g.classList.contains('hidden')) g.classList.remove('hidden'); else g.classList.add('hidden');
}

function renderGuide() {
  const el = $('guideContent');
  if (!el) return;
  const testerGuide = `
    <h4>Tester</h4>
    <ol>
      <li>Open bugs assigned to you from the Bug List.</li>
      <li>Verify fixes and add comments if needed.</li>
      <li>If verified and status is <strong>Fixed</strong>, click <strong>Close</strong>.</li>
    </ol>`;
  const devGuide = `
    <h4>Developer</h4>
    <ol>
      <li>Pick up assigned bugs from the list.</li>
      <li>Mark status <strong>In Progress</strong> while working.</li>
      <li>When fixed, set status to <strong>Fixed</strong> and add notes in comments.</li>
    </ol>`;
  const anonGuide = `<p>Please login to see role-specific guidance.</p>`;
  el.innerHTML = currentUser ? (currentUser.role === 'tester' ? testerGuide + devGuide : (currentUser.role === 'developer' ? devGuide + testerGuide : devGuide + testerGuide)) : anonGuide;
}

function renderRolePortal() {
  const banner = $('roleBanner');
  const app = $('appSection');
  const reportCard = document.querySelector('#bugForm')?.closest('.card');
  if (!currentUser) {
    banner.textContent = '';
    app.classList.remove('portal-tester','portal-developer');
    return;
  }
  if (currentUser.role === 'tester') {
    banner.textContent = 'Tester Portal';
    app.classList.add('portal-tester'); app.classList.remove('portal-developer');
    if (reportCard) reportCard.classList.remove('hidden');
  } else if (currentUser.role === 'developer') {
    banner.textContent = 'Developer Portal';
    app.classList.add('portal-developer'); app.classList.remove('portal-tester');
    if (reportCard) reportCard.classList.add('hidden');
  } else {
    banner.textContent = currentUser.role + ' Portal';
    app.classList.remove('portal-tester','portal-developer');
    if (reportCard) reportCard.classList.remove('hidden');
  }
}

async function markFixed() {
  if (!currentBugId) return;
  try {
    await api(`/api/bugs/${currentBugId}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Fixed' })
    });
    await openBug(currentBugId);
    await loadBugs(); await loadStats();
    alert('Marked as Fixed');
  } catch (err) { alert(err.message); }
}

async function updateBug() {
  try {
    await api(`/api/bugs/${currentBugId}`, {
      method: "PUT",
      body: JSON.stringify({
        status: $("detailStatus").value,
        priority: $("detailPriority").value,
        assigned_to: $("detailAssignee").value || null
      })
    });
    await openBug(currentBugId);
    await loadBugs(); await loadStats();
    alert("Bug updated");
  } catch (err) { alert(err.message); }
}

async function loadComments() {
  const rows = await api(`/api/bugs/${currentBugId}/comments`);
  $("comments").innerHTML = rows.length
    ? rows.map(c => `<div class="comment"><strong>${escapeHtml(c.name)}</strong>: ${escapeHtml(c.comment)}</div>`).join("")
    : "<p>No comments yet.</p>";
}

async function loadHistory() {
  const rows = await api(`/api/bugs/${currentBugId}/history`);
  $("history").innerHTML = rows.length
    ? rows.map(h => `<div class="history"><strong>${escapeHtml(h.action)}</strong> — ${escapeHtml(h.old_value || "")} → ${escapeHtml(h.new_value || "")}<br><small>${escapeHtml(h.name)} | ${new Date(h.created_at).toLocaleString()}</small></div>`).join("")
    : "<p>No history yet.</p>";
}

$("commentForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await api(`/api/bugs/${currentBugId}/comments`, {
      method: "POST",
      body: JSON.stringify({ comment: $("comment").value })
    });
    $("comment").value = "";
    await loadComments();
  } catch (err) { alert(err.message); }
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[c]));
}

if (token) {
  // The token is enough to show the application; expired tokens are handled by API calls.
  $("authSection").classList.add("hidden");
  $("appSection").classList.remove("hidden");
  $("logoutBtn").classList.remove("hidden");
  $("userInfo").textContent = "Logged-in user";
  loadAll().catch(() => {
    localStorage.removeItem("bugToken");
    location.reload();
  });
}
