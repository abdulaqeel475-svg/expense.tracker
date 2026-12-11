/* =========================================================
   Paisa Track - Expense Tracker
   Idea: all data lives in ONE array called "entries".
   Whenever it changes -> save() to localStorage -> render() redraws the page.
   ========================================================= */

const STORAGE_KEY = "paisa-track-entries";
const categories = ["Food", "Transport", "Shopping", "Bills", "Education", "Salary", "Other"];

// ---------- 1. State (the data) ----------
let entries = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let currentType = "expense"; // "expense" or "income"
let editingId = null;        // null = adding new, otherwise id of entry being edited

// ---------- 2. Grab HTML elements ----------
const form = document.getElementById("entryForm");
const titleEl = document.getElementById("title");
const amountEl = document.getElementById("amount");
const dateEl = document.getElementById("date");
const categoryEl = document.getElementById("category");
const filterEl = document.getElementById("filter");
const searchEl = document.getElementById("search");
const listEl = document.getElementById("list");
const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const formTitle = document.getElementById("formTitle");
const themeBtn = document.getElementById("themeBtn");

// ---------- 3. Small helper functions ----------
const money = n => "Rs " + n.toLocaleString("en-PK");
const today = () => new Date().toISOString().split("T")[0];

// Stops users from injecting HTML (e.g. <script>) through the title
function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

// ---------- 4. Fill dropdowns ----------
function fillDropdowns() {
  categoryEl.innerHTML = categories.map(c => `<option>${c}</option>`).join("");
  filterEl.innerHTML = `<option value="All">All categories</option>` +
    categories.map(c => `<option>${c}</option>`).join("");
}

// ---------- 5. Add / Update entry ----------
form.addEventListener("submit", e => {
  e.preventDefault(); // stop page reload

  const amount = parseFloat(amountEl.value);
  if (!titleEl.value.trim() || !(amount > 0)) return;

  const data = {
    title: titleEl.value.trim(),
    amount: amount,
    category: categoryEl.value,
    date: dateEl.value,
    type: currentType
  };

  if (editingId) {
    // Edit mode: find the old entry and replace its values
    entries = entries.map(item => item.id === editingId ? { ...item, ...data } : item);
  } else {
    // Add mode: Date.now() gives a unique id
    entries.unshift({ id: Date.now(), ...data });
  }

  save();
  resetForm();
  render();
});

function resetForm() {
  form.reset();
  dateEl.value = today();
  editingId = null;
  setType("expense");
  formTitle.textContent = "Add an entry";
  submitBtn.textContent = "Add entry";
  cancelBtn.hidden = true;
}
cancelBtn.addEventListener("click", resetForm);

// ---------- 6. Income / Expense switch ----------
function setType(type) {
  currentType = type;
  document.querySelectorAll(".type-btn").forEach(btn =>
    btn.classList.toggle("active", btn.dataset.type === type));
}
document.querySelectorAll(".type-btn").forEach(btn =>
  btn.addEventListener("click", () => setType(btn.dataset.type)));

// ---------- 7. Delete and Edit (buttons inside the list) ----------
listEl.addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = Number(btn.dataset.id);

  if (btn.dataset.action === "delete") {
    entries = entries.filter(item => item.id !== id);
    save();
    render();
  }

  if (btn.dataset.action === "edit") {
    const item = entries.find(x => x.id === id);
    titleEl.value = item.title;
    amountEl.value = item.amount;
    dateEl.value = item.date;
    categoryEl.value = item.category;
    setType(item.type);
    editingId = id;
    formTitle.textContent = "Edit entry";
    submitBtn.textContent = "Update entry";
    cancelBtn.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

// ---------- 8. Drawing the page ----------
function renderSummary() {
  const income = entries.filter(x => x.type === "income").reduce((sum, x) => sum + x.amount, 0);
  const expense = entries.filter(x => x.type === "expense").reduce((sum, x) => sum + x.amount, 0);
  document.getElementById("totalIncome").textContent = money(income);
  document.getElementById("totalExpense").textContent = money(expense);
  document.getElementById("balance").textContent = money(income - expense);
}

function renderList() {
  const search = searchEl.value.toLowerCase();
  const category = filterEl.value;

  // Keep only entries that match both the search text and the chosen category
  const shown = entries.filter(x =>
    x.title.toLowerCase().includes(search) &&
    (category === "All" || x.category === category));

  if (shown.length === 0) {
    listEl.innerHTML = `<li class="empty">No entries yet. Add your first one using the form.</li>`;
    return;
  }

  listEl.innerHTML = shown.map(x => `
    <li class="item ${x.type}">
      <div class="item-main">
        <div class="item-title">${escapeHTML(x.title)}</div>
        <div class="item-meta">${x.category} • ${x.date}</div>
      </div>
      <div class="item-amount">${x.type === "income" ? "+" : "-"}${money(x.amount)}</div>
      <div class="item-btns">
        <button data-action="edit" data-id="${x.id}" aria-label="Edit">✏️</button>
        <button data-action="delete" data-id="${x.id}" aria-label="Delete">🗑️</button>
      </div>
    </li>`).join("");
}

function renderChart() {
  const chart = document.getElementById("chart");
  const totals = {};
  entries.filter(x => x.type === "expense").forEach(x => {
    totals[x.category] = (totals[x.category] || 0) + x.amount;
  });

  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  if (rows.length === 0) {
    chart.innerHTML = `<p class="empty">Add an expense to see where your money goes.</p>`;
    return;
  }

  const biggest = rows[0][1];
  chart.innerHTML = rows.map(([name, total]) => `
    <div class="bar-row">
      <div class="bar-top"><span>${name}</span><span>${money(total)}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${(total / biggest) * 100}%"></div></div>
    </div>`).join("");
}

function render() {
  renderSummary();
  renderList();
  renderChart();
}

// Re-draw the list when the user types in search or changes the filter
searchEl.addEventListener("input", renderList);
filterEl.addEventListener("change", renderList);

// ---------- 9. Dark mode ----------
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem("paisa-track-theme", theme);
}
themeBtn.addEventListener("click", () => {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  applyTheme(isDark ? "light" : "dark");
});

// ---------- 10. Start the app ----------
applyTheme(localStorage.getItem("paisa-track-theme") || "light");
fillDropdowns();
dateEl.value = today();
render();