const state = { user: null, tab: "equipment" };

const $ = id => document.getElementById(id);

const ROLE_ACCESS = {
  admin: ["admin", "book", "maintenance", "reports", "status", "faultUpdate"],
  technician: ["maintenance", "reports", "status", "faultUpdate"],
  academic: ["book"]
};

function hasAccess(key) {
  return Boolean(state.user) && ROLE_ACCESS[state.user.role].includes(key);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function showMessage(text, type = "error") {
  const box = $("message");
  box.textContent = text;
  box.className = type;
  box.hidden = false;
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => { box.hidden = true; }, 5000);
}

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function formatDate(iso) {
  return iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" }) : "";
}

function label(status) {
  return String(status).replace(/_/g, " ");
}

function setUser(user) {
  state.user = user;
  $("login-view").hidden = Boolean(user);
  $("app-view").hidden = !user;
  $("user-bar").hidden = !user;
  if (!user) return;
  document.querySelector("[data-cy=current-user]").textContent = `${user.name} (${user.role})`;
  document.querySelectorAll("[data-perm]").forEach(el => {
    el.hidden = !hasAccess(el.dataset.perm);
  });
  switchTab("equipment");
}

function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach(s => { s.hidden = s.id !== `tab-${tab}`; });
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  const loaders = { equipment: loadEquipment, bookings: loadBookings, faults: loadFaults, maintenance: loadMaintenance, reports: loadReports };
  loaders[tab]().catch(err => showMessage(err.message));
}

const NEXT_STATUSES = {
  available: ["booked", "under_maintenance", "out_of_service"],
  booked: ["available", "under_maintenance"],
  under_maintenance: ["available", "out_of_service"],
  out_of_service: ["under_maintenance"]
};

async function loadEquipment() {
  const params = new URLSearchParams({
    query: $("search-query").value,
    status: $("search-status").value,
    location: $("search-location").value
  });
  const items = await api("GET", `/api/equipment?${params}`);
  $("equipment-rows").innerHTML = items.length === 0
    ? `<tr><td colspan="5" data-cy="equipment-empty">No equipment found</td></tr>`
    : items.map(e => `
      <tr data-cy="equipment-row" data-id="${escapeHtml(e.id)}">
        <td>${escapeHtml(e.id)}</td>
        <td>${escapeHtml(e.name)}<br><small>${escapeHtml(e.description)}</small></td>
        <td>${escapeHtml(e.location)}</td>
        <td><span class="badge ${escapeHtml(e.status)}" data-cy="equipment-status">${escapeHtml(label(e.status))}</span></td>
        <td>
          ${hasAccess("status") ? `
            <select data-cy="status-select" data-id="${escapeHtml(e.id)}" aria-label="Change status of ${escapeHtml(e.name)}">
              <option value="">Change status...</option>
              ${NEXT_STATUSES[e.status].map(s => `<option value="${s}">${label(s)}</option>`).join("")}
            </select>` : ""}
          ${hasAccess("admin") ? `
            <button data-cy="edit-equipment" data-id="${escapeHtml(e.id)}">Edit</button>
            <button data-cy="delete-equipment" data-id="${escapeHtml(e.id)}">Delete</button>` : ""}
        </td>
      </tr>`).join("");
  state.equipment = items;
}

async function loadBookings() {
  const items = await api("GET", "/api/bookings");
  $("booking-rows").innerHTML = items.length === 0
    ? `<tr><td colspan="7" data-cy="booking-empty">No bookings</td></tr>`
    : items.map(b => {
      const canCancel = b.status === "active" && new Date(b.end) > new Date() &&
        (state.user.role === "admin" || (state.user.role === "academic" && b.userId === state.user.id));
      return `
      <tr data-cy="booking-row" data-id="${escapeHtml(b.id)}">
        <td>${escapeHtml(b.id)}</td>
        <td>${escapeHtml(b.equipmentId)}</td>
        <td>${formatDate(b.start)}</td>
        <td>${formatDate(b.end)}</td>
        <td>${escapeHtml(b.username)}</td>
        <td><span class="badge" data-cy="booking-status">${escapeHtml(b.status)}</span></td>
        <td>${canCancel ? `<button data-cy="cancel-booking" data-id="${escapeHtml(b.id)}">Cancel</button>` : ""}</td>
      </tr>`;
    }).join("");
}

async function loadFaults() {
  const items = await api("GET", "/api/faults");
  const next = { open: ["in_progress", "resolved"], in_progress: ["resolved"], resolved: [] };
  $("fault-rows").innerHTML = items.length === 0
    ? `<tr><td colspan="6" data-cy="fault-empty">No faults reported</td></tr>`
    : items.map(f => `
      <tr data-cy="fault-row" data-id="${escapeHtml(f.id)}">
        <td>${escapeHtml(f.id)}</td>
        <td>${escapeHtml(f.equipmentId)}</td>
        <td><span class="badge ${escapeHtml(f.severity)}">${escapeHtml(f.severity)}</span></td>
        <td>${escapeHtml(f.description)}</td>
        <td data-cy="fault-status">${escapeHtml(label(f.status))}</td>
        <td>${hasAccess("faultUpdate") ? next[f.status].map(s =>
          `<button data-cy="fault-${s}" data-id="${escapeHtml(f.id)}" data-status="${s}">${label(s)}</button>`).join("") : ""}</td>
      </tr>`).join("");
}

async function loadMaintenance() {
  const [items, techs] = await Promise.all([api("GET", "/api/maintenance"), api("GET", "/api/technicians")]);
  $("maintenance-technician").innerHTML = `<option value="">Choose...</option>` +
    techs.map(t => `<option value="${escapeHtml(t.username)}">${escapeHtml(t.name)}</option>`).join("");
  $("maintenance-rows").innerHTML = items.length === 0
    ? `<tr><td colspan="7" data-cy="maintenance-empty">No maintenance scheduled</td></tr>`
    : items.map(t => `
      <tr data-cy="maintenance-row" data-id="${escapeHtml(t.id)}">
        <td>${escapeHtml(t.id)}</td>
        <td>${escapeHtml(t.equipmentId)}</td>
        <td>${escapeHtml(t.task)}</td>
        <td>${formatDate(t.scheduledDate)}</td>
        <td>${escapeHtml(t.technician)}</td>
        <td data-cy="maintenance-state">${t.completed ? "Completed" : t.overdue ? `<span class="badge overdue">Overdue (${t.daysOverdue} days)</span>` : "Scheduled"}</td>
        <td>${t.completed ? "" : `<button data-cy="complete-maintenance" data-id="${escapeHtml(t.id)}">Mark complete</button>`}</td>
      </tr>`).join("");
}

async function loadReports() {
  const r = await api("GET", "/api/reports/summary");
  const list = obj => Object.entries(obj).map(([k, v]) => `<li>${escapeHtml(label(k))}: <strong>${v}</strong></li>`).join("");
  $("report-content").innerHTML = `
    <div class="cards">
      <div class="card" data-cy="report-availability"><h3>Availability</h3><p><strong>${r.availabilityRate}%</strong> of ${r.totalEquipment} items available</p></div>
      <div class="card" data-cy="report-status"><h3>Equipment by status</h3><ul>${list(r.equipmentByStatus)}</ul></div>
      <div class="card" data-cy="report-faults"><h3>Open faults (${r.totalOpenFaults})</h3><ul>${list(r.openFaults)}</ul></div>
      <div class="card" data-cy="report-maintenance"><h3>Maintenance</h3><p>Overdue tasks: <strong>${r.overdueMaintenance}</strong></p><p>Active bookings: <strong>${r.activeBookings}</strong></p></div>
    </div>`;
}

function resetEquipmentForm() {
  $("equipment-form").reset();
  $("equipment-id").value = "";
  $("equipment-form-title").textContent = "Add equipment";
}

async function run(action, successText) {
  try {
    await action();
    if (successText) showMessage(successText, "success");
    await switchTab(state.tab);
  } catch (err) {
    showMessage(err.message);
  }
}

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const user = await api("POST", "/api/login", { username: $("login-username").value, password: $("login-password").value });
    $("login-form").reset();
    setUser(user);
  } catch (err) {
    showMessage(err.message);
  }
});

$("logout-btn").addEventListener("click", async () => {
  await api("POST", "/api/logout");
  setUser(null);
});

document.querySelectorAll("nav button").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));

$("search-form").addEventListener("submit", e => {
  e.preventDefault();
  loadEquipment().catch(err => showMessage(err.message));
});

$("equipment-form").addEventListener("submit", e => {
  e.preventDefault();
  const id = $("equipment-id").value;
  const body = { name: $("equipment-name").value, location: $("equipment-location").value, description: $("equipment-description").value };
  run(async () => {
    await (id ? api("PUT", `/api/equipment/${id}`, body) : api("POST", "/api/equipment", body));
    resetEquipmentForm();
  }, id ? "Equipment updated" : "Equipment added");
});

$("equipment-cancel").addEventListener("click", resetEquipmentForm);

$("tab-equipment").addEventListener("click", e => {
  const id = e.target.dataset.id;
  if (e.target.dataset.cy === "edit-equipment") {
    const item = state.equipment.find(x => x.id === id);
    $("equipment-id").value = item.id;
    $("equipment-name").value = item.name;
    $("equipment-location").value = item.location;
    $("equipment-description").value = item.description;
    $("equipment-form-title").textContent = `Edit ${item.id}`;
  }
  if (e.target.dataset.cy === "delete-equipment") {
    run(() => api("DELETE", `/api/equipment/${id}`), `Deleted ${id}`);
  }
});

$("tab-equipment").addEventListener("change", e => {
  if (e.target.dataset.cy === "status-select" && e.target.value) {
    run(() => api("PATCH", `/api/equipment/${e.target.dataset.id}/status`, { status: e.target.value }), "Status updated");
  }
});

$("booking-form").addEventListener("submit", e => {
  e.preventDefault();
  const toIso = v => (v ? new Date(v).toISOString() : "");
  run(async () => {
    await api("POST", "/api/bookings", {
      equipmentId: $("booking-equipment").value.trim(),
      start: toIso($("booking-start").value),
      end: toIso($("booking-end").value),
      purpose: $("booking-purpose").value
    });
    $("booking-form").reset();
  }, "Booking confirmed");
});

$("tab-bookings").addEventListener("click", e => {
  if (e.target.dataset.cy === "cancel-booking") {
    run(() => api("PATCH", `/api/bookings/${e.target.dataset.id}/cancel`), "Booking cancelled");
  }
});

$("fault-form").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    await api("POST", "/api/faults", {
      equipmentId: $("fault-equipment").value.trim(),
      severity: $("fault-severity").value,
      description: $("fault-description").value
    });
    $("fault-form").reset();
  }, "Fault reported");
});

$("tab-faults").addEventListener("click", e => {
  if (e.target.dataset.status) {
    run(() => api("PATCH", `/api/faults/${e.target.dataset.id}/status`, { status: e.target.dataset.status }), "Fault updated");
  }
});

$("maintenance-form").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    await api("POST", "/api/maintenance", {
      equipmentId: $("maintenance-equipment").value.trim(),
      task: $("maintenance-task").value,
      scheduledDate: $("maintenance-date").value,
      technician: $("maintenance-technician").value
    });
    $("maintenance-form").reset();
  }, "Maintenance scheduled");
});

$("tab-maintenance").addEventListener("click", e => {
  if (e.target.dataset.cy === "complete-maintenance") {
    run(() => api("PATCH", `/api/maintenance/${e.target.dataset.id}/complete`), "Maintenance completed");
  }
});

api("GET", "/api/me").then(setUser).catch(() => setUser(null));
