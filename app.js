const API_URL = "https://dailyfoodrecalls.com/api/recalls.json";

let allRecalls = [];
let filteredRecalls = [];

const elements = {
  loading: document.getElementById("loading"),
  error: document.getElementById("error"),
  results: document.getElementById("results"),
  empty: document.getElementById("empty"),
  stats: document.getElementById("stats"),
  visibleCount: document.getElementById("visibleCount"),
  totalCount: document.getElementById("totalCount"),
  searchInput: document.getElementById("searchInput"),
  classFilter: document.getElementById("classFilter"),
  agencyFilter: document.getElementById("agencyFilter"),
  clearFilters: document.getElementById("clearFilters"),
  retryBtn: document.getElementById("retryBtn"),
};

async function fetchRecalls() {
  showLoading();
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Network response was not ok");
    const data = await res.json();
    allRecalls = data.recalls || [];
    elements.totalCount.textContent = allRecalls.length;
    applyFilters();
  } catch (err) {
    console.error(err);
    showError();
  }
}

function applyFilters() {
  const query = elements.searchInput.value.trim().toLowerCase();
  const classValue = elements.classFilter.value;
  const agencyValue = elements.agencyFilter.value;

  filteredRecalls = allRecalls.filter((recall) => {
    // Class filter
    if (classValue && String(recall.class) !== classValue) return false;

    // Agency filter
    if (agencyValue && recall.agency !== agencyValue) return false;

    // Search
    if (query) {
      const searchable = [
        recall.product,
        recall.brand,
        recall.company,
        recall.hazard,
        recall.reason,
        ...(recall.allergens || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(query)) return false;
    }

    return true;
  });

  renderResults();
}

function renderResults() {
  elements.loading.classList.add("hidden");
  elements.error.classList.add("hidden");
  elements.stats.classList.remove("hidden");
  elements.visibleCount.textContent = filteredRecalls.length;

  if (filteredRecalls.length === 0) {
    elements.results.innerHTML = "";
    elements.empty.classList.remove("hidden");
    return;
  }

  elements.empty.classList.add("hidden");

  elements.results.innerHTML = filteredRecalls
    .map((recall, index) => createCard(recall, index))
    .join("");

  // Attach expand listeners
  document.querySelectorAll("[data-expand]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".card");
      card.classList.toggle("expanded");
      btn.textContent = card.classList.contains("expanded")
        ? "Show less"
        : "Show more";
    });
  });
}

function createCard(recall, index) {
  const classLabel = recall.class ? `Class ${recall.class}` : "Unknown";
  const classBadge = recall.class
    ? `<span class="badge badge-class-${recall.class}">${classLabel}</span>`
    : "";

  const agencyBadge = recall.agency
    ? `<span class="badge badge-${recall.agency.toLowerCase()}">${recall.agency}</span>`
    : "";

  const date = recall.recallInitiated || recall.reportDate || "—";
  const states = (recall.affectedStates || []).join(", ") || "—";
  const allergens =
    recall.allergens && recall.allergens.length
      ? recall.allergens.join(", ")
      : "None listed";

  return `
    <article class="card" data-id="${recall.id}">
      <div class="card-header">
        <h2 class="card-title">${escapeHtml(recall.product || "Untitled product")}</h2>
        <div class="badges">
          ${classBadge}
          ${agencyBadge}
        </div>
      </div>

      <div class="meta">
        <strong>${escapeHtml(recall.brand || recall.company || "Unknown brand")}</strong>
        · ${escapeHtml(date)}
        · ${escapeHtml(states)}
      </div>

      <p class="reason">${escapeHtml(recall.reason || "No reason provided.")}</p>

      <div class="details">
        <p><strong>Hazard:</strong> ${escapeHtml(recall.hazard || "—")} ${
          recall.hazardType ? `(${escapeHtml(recall.hazardType)})` : ""
        }</p>
        <p><strong>Allergens:</strong> ${escapeHtml(allergens)}</p>
        <p><strong>What to do:</strong> ${escapeHtml(
          recall.whatToDo || "Follow the official notice."
        )}</p>
        ${
          recall.quantity
            ? `<p><strong>Quantity:</strong> ${escapeHtml(recall.quantity)}</p>`
            : ""
        }
        ${
          recall.lotCodes && recall.lotCodes.length
            ? `<p><strong>Lot codes:</strong> ${escapeHtml(
                recall.lotCodes.join(", ")
              )}</p>`
            : ""
        }
      </div>

      <div class="card-actions">
        <button data-expand type="button">Show more</button>
        ${
          recall.officialUrl
            ? `<a href="${escapeHtml(
                recall.officialUrl
              )}" target="_blank" rel="noopener" class="primary">Official Notice</a>`
            : ""
        }
      </div>
    </article>
  `;
}

function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showLoading() {
  elements.loading.classList.remove("hidden");
  elements.error.classList.add("hidden");
  elements.results.innerHTML = "";
  elements.empty.classList.add("hidden");
  elements.stats.classList.add("hidden");
}

function showError() {
  elements.loading.classList.add("hidden");
  elements.error.classList.remove("hidden");
  elements.results.innerHTML = "";
  elements.empty.classList.add("hidden");
  elements.stats.classList.add("hidden");
}

// Event listeners
elements.searchInput.addEventListener("input", debounce(applyFilters, 250));
elements.classFilter.addEventListener("change", applyFilters);
elements.agencyFilter.addEventListener("change", applyFilters);

elements.clearFilters.addEventListener("click", () => {
  elements.searchInput.value = "";
  elements.classFilter.value = "";
  elements.agencyFilter.value = "";
  applyFilters();
});

elements.retryBtn.addEventListener("click", fetchRecalls);

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Start
fetchRecalls();