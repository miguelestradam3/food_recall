const API_URL = "https://dailyfoodrecalls.com/api/recalls.json";
const PAGE_SIZE = 10;

let allRecalls = [];
let filteredRecalls = [];
const initialUrlState = getUrlState();
let currentPage = initialUrlState.page;

const elements = {
  pageLoader: document.getElementById("pageLoader"),
  backToTop: document.querySelector(".back-to-top"),
  loading: document.getElementById("loading"),
  error: document.getElementById("error"),
  results: document.getElementById("results"),
  empty: document.getElementById("empty"),
  stats: document.getElementById("stats"),
  visibleCount: document.getElementById("visibleCount"),
  totalCount: document.getElementById("totalCount"),
  rangeStart: document.getElementById("rangeStart"),
  rangeEnd: document.getElementById("rangeEnd"),
  pagination: document.getElementById("pagination"),
  paginationList: document.getElementById("paginationList"),
  searchInput: document.getElementById("searchInput"),
  classFilter: document.getElementById("classFilter"),
  agencyFilter: document.getElementById("agencyFilter"),
  clearFilters: document.getElementById("clearFilters"),
  retryBtn: document.getElementById("retryBtn"),
};

elements.searchInput.value = initialUrlState.query;
elements.classFilter.value = initialUrlState.classValue;
elements.agencyFilter.value = initialUrlState.agencyValue;

async function fetchRecalls() {
  showLoading();
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("Network response was not ok");
    const data = await res.json();
    hidePageLoader();
    allRecalls = data.recalls || [];
    elements.totalCount.textContent = allRecalls.length;
    applyFilters({ resetPage: false, updateHistory: false });
    const recallId = new URLSearchParams(window.location.search).get("recall");
    const foundRecallId = openRecallFromUrl();
    syncUrl(true, foundRecallId ? recallId : "");
  } catch (err) {
    console.error(err);
    showError();
  }
}

function applyFilters({ resetPage = true, replaceHistory = true, updateHistory = true } = {}) {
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

  if (resetPage) currentPage = 1;
  renderResults();
  if (updateHistory) syncUrl(replaceHistory);
}

function renderResults() {
  elements.loading.classList.add("hidden");
  elements.error.classList.add("hidden");
  elements.stats.classList.remove("hidden");
  elements.visibleCount.textContent = filteredRecalls.length;
  const pageCount = Math.ceil(filteredRecalls.length / PAGE_SIZE);
  currentPage = Math.min(currentPage, Math.max(pageCount, 1));

  if (filteredRecalls.length === 0) {
    elements.results.innerHTML = "";
    elements.empty.classList.remove("hidden");
    elements.pagination.classList.add("hidden");
    elements.rangeStart.textContent = "0";
    elements.rangeEnd.textContent = "0";
    return;
  }

  elements.empty.classList.add("hidden");
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, filteredRecalls.length);
  elements.rangeStart.textContent = startIndex + 1;
  elements.rangeEnd.textContent = endIndex;

  elements.results.innerHTML = filteredRecalls
    .slice(startIndex, endIndex)
    .map((recall) => createCard(recall))
    .join("");

  renderPagination(pageCount);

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

  document.querySelectorAll("[data-copy-recall]").forEach((btn) => {
    btn.addEventListener("click", () => copyRecallLink(btn));
  });
}

function openRecallFromUrl() {
  const recallId = new URLSearchParams(window.location.search).get("recall");
  if (!recallId) return false;

  const recallIndex = filteredRecalls.findIndex(
    (recall) => String(recall.id) === recallId
  );
  if (recallIndex < 0) return false;

  currentPage = Math.floor(recallIndex / PAGE_SIZE) + 1;
  renderResults();
  const card = Array.from(elements.results.querySelectorAll("[data-id]")).find(
    (item) => item.dataset.id === recallId
  );
  if (card) {
    card.classList.add("linked-recall");
    card.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  return true;
}

function renderPagination(pageCount) {
  if (pageCount <= 1) {
    elements.pagination.classList.add("hidden");
    elements.paginationList.innerHTML = "";
    return;
  }

  elements.pagination.classList.remove("hidden");
  const pageWindow = 5;
  const firstPage = Math.max(
    1,
    Math.min(currentPage - Math.floor(pageWindow / 2), pageCount - pageWindow + 1)
  );
  const lastPage = Math.min(pageCount, firstPage + pageWindow - 1);
  const pageItems = [];

  pageItems.push(createPageItem("Previous", currentPage - 1, currentPage === 1));
  for (let page = firstPage; page <= lastPage; page += 1) {
    pageItems.push(createPageItem(String(page), page, false, page === currentPage));
  }
  pageItems.push(createPageItem("Next", currentPage + 1, currentPage === pageCount));

  elements.paginationList.innerHTML = pageItems.join("");
  elements.paginationList.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      currentPage = Number(button.dataset.page);
      renderResults();
      syncUrl(false);
      elements.pagination.focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function getUrlState() {
  const params = new URLSearchParams(window.location.search);
  const requestedClass = params.get("class") || "";
  const requestedAgency = params.get("agency") || "";
  const requestedPage = Number.parseInt(params.get("page"), 10);

  return {
    query: params.get("q") || "",
    classValue: ["1", "2", "3"].includes(requestedClass) ? requestedClass : "",
    agencyValue: ["FDA", "USDA"].includes(requestedAgency) ? requestedAgency : "",
    page: Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
  };
}

function syncUrl(replace = true, recallId = "") {
  const url = new URL(window.location.href);
  const query = elements.searchInput.value.trim();
  const classValue = elements.classFilter.value;
  const agencyValue = elements.agencyFilter.value;

  if (query) url.searchParams.set("q", query);
  else url.searchParams.delete("q");
  if (classValue) url.searchParams.set("class", classValue);
  else url.searchParams.delete("class");
  if (agencyValue) url.searchParams.set("agency", agencyValue);
  else url.searchParams.delete("agency");
  if (currentPage > 1) url.searchParams.set("page", currentPage);
  else url.searchParams.delete("page");
  if (recallId) url.searchParams.set("recall", recallId);
  else url.searchParams.delete("recall");

  const method = replace ? "replaceState" : "pushState";
  window.history[method]({}, "", url);
}

function restoreFromUrl() {
  const state = getUrlState();
  elements.searchInput.value = state.query;
  elements.classFilter.value = state.classValue;
  elements.agencyFilter.value = state.agencyValue;
  currentPage = state.page;
  applyFilters({ resetPage: false, replaceHistory: true, updateHistory: false });
  openRecallFromUrl();
}

async function copyRecallLink(button) {
  const url = new URL(window.location.href);
  url.searchParams.delete("q");
  url.searchParams.delete("class");
  url.searchParams.delete("agency");
  url.searchParams.delete("page");
  url.searchParams.set("recall", button.dataset.copyRecall);

  try {
    await navigator.clipboard.writeText(url.href);
  } catch (err) {
    const input = document.createElement("textarea");
    input.value = url.href;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.append(input);
    input.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (copyError) {
      copied = false;
    }
    input.remove();
    if (!copied) {
      window.prompt("Copy this recall link:", url.href);
      return;
    }
  }

  const originalLabel = button.textContent;
  button.textContent = "Link copied";
  button.classList.add("link-copied");
  window.setTimeout(() => {
    button.textContent = originalLabel;
    button.classList.remove("link-copied");
  }, 2200);
}

function createPageItem(label, page, disabled, active = false) {
  const stateClass = `${disabled ? " disabled" : ""}${active ? " active" : ""}`;
  const ariaCurrent = active ? ' aria-current="page"' : "";
  const disabledAttribute = disabled ? ' aria-disabled="true" tabindex="-1" disabled' : "";

  return `<li class="page-item${stateClass}">
    <button class="page-link" type="button" data-page="${page}"${ariaCurrent}${disabledAttribute}>${label}</button>
  </li>`;
}

function createCard(recall) {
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
    <article class="card" data-id="${escapeHtml(recall.id)}">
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
          recall.id !== undefined && recall.id !== null
            ? `<button data-copy-recall="${escapeHtml(recall.id)}" type="button">Copy recall link</button>`
            : ""
        }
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
  if (text === undefined || text === null) return "";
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
  elements.pagination.classList.add("hidden");
}

function showError() {
  hidePageLoader();
  elements.loading.classList.add("hidden");
  elements.error.classList.remove("hidden");
  elements.results.innerHTML = "";
  elements.empty.classList.add("hidden");
  elements.stats.classList.add("hidden");
  elements.pagination.classList.add("hidden");
}

function hidePageLoader() {
  elements.pageLoader.classList.add("is-hidden");
}

// Event listeners
elements.searchInput.addEventListener("input", debounce(() => applyFilters(), 250));
elements.classFilter.addEventListener("change", () => applyFilters({ replaceHistory: false }));
elements.agencyFilter.addEventListener("change", () => applyFilters({ replaceHistory: false }));

elements.clearFilters.addEventListener("click", () => {
  elements.searchInput.value = "";
  elements.classFilter.value = "";
  elements.agencyFilter.value = "";
  applyFilters({ replaceHistory: false });
});

elements.retryBtn.addEventListener("click", fetchRecalls);
window.addEventListener("popstate", restoreFromUrl);
window.addEventListener("scroll", () => {
  elements.backToTop.classList.toggle("is-visible", window.scrollY > 300);
}, { passive: true });

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Start
fetchRecalls();
