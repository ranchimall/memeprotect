const PROTECTION_TOKENS = [
  "InternAttention",
  "InternConsumption",
  "InternCashflow",
  "TengiConsumption",
  "MessengerConsumption"
];

function pickRandomTokens() {
  const count = Math.random() < 0.5 ? 1 : 2;
  const shuffled = [...PROTECTION_TOKENS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((name) => {
    const qty = (Math.floor(Math.random() * 19) + 2) * 500;
    return `${name} ${qty}#`;
  });
}

const SAMPLE_POSITIONS = [
  {
    id: "pz_tx_01",
    floId: "FPf8MQfD6Pwasw6z55TX9vFtUqTyKESTan",
    sourceAsset: "Fresh USDT (Launchpad)",
    depositDate: "2026-12-28",
    investedUsd: 5.0,
    usdaiOwned: 5.0,
    tokensOwned: ["InternAttention 5000#"],
    portfolioUsd: 5.85,
    withdrawableUsd: 1.25,
    allocation: "NavierStok (NS) + RanchiMall Assets",
    releaseRule: "Safe partial release active (21% unlocked)"
  },
  {
    id: "pz_tx_02",
    floId: "FBBstZ2GretgQqDP55yt8iVd4KNZkdvEzH",
    sourceAsset: "AKITA → USDAI",
    depositDate: "2026-12-20",
    investedUsd: 250.0,
    usdaiOwned: 250.0,
    tokensOwned: ["InternConsumption 5000#", "TengiConsumption 10000#"],
    portfolioUsd: 284.5,
    withdrawableUsd: 62.0,
    allocation: "NavierStok (NS) + Attention Tokens",
    releaseRule: "Safe partial release active (22% unlocked)"
  },
  {
    id: "pz_tx_03",
    floId: "F9xKmPqR2vL8nT4wB6yC1dF3hJ5kM9pS2u",
    sourceAsset: "TRUMP → USDAI",
    depositDate: "2026-12-27",
    investedUsd: 750.0,
    usdaiOwned: 750.0,
    tokensOwned: ["MessengerConsumption 12500#", "InternCashflow 3200#"],
    portfolioUsd: 768.2,
    withdrawableUsd: 0.0,
    allocation: "USDAI Reserve + NavierStok (NS)",
    releaseRule: "Initial protection lock — awaiting safe window"
  }
];

let positions = [...SAMPLE_POSITIONS];
let totalOutflow = 0;
let activeDepositMode = "meme";
let withdrawingId = null;

const $ = (id) => document.getElementById(id);

function formatUsd(val) {
  return Number(val || 0).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function notify(message, type = "success") {
  const container = $("toast_container");
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3500);
}

function updateSummaryStats() {
  const totalInflow = positions.reduce((sum, p) => sum + p.investedUsd, 0);
  const totalPortfolio = positions.reduce((sum, p) => sum + p.portfolioUsd, 0);
  const totalWithdrawable = positions.reduce((sum, p) => sum + p.withdrawableUsd, 0);

  $("header_inflow").textContent = formatUsd(totalInflow);
  $("header_outflow").textContent = formatUsd(totalOutflow);
  $("stat_inflow").textContent = formatUsd(totalInflow);
  $("stat_outflow").textContent = formatUsd(totalOutflow);
  $("stat_portfolio").textContent = formatUsd(totalPortfolio);
  $("stat_withdrawable").textContent = formatUsd(totalWithdrawable);
}

function renderPositions(filterText = "") {
  const list = $("position_list");
  const empty = $("position_empty_state");
  const query = filterText.trim().toLowerCase();

  const filtered = positions.filter(
    (p) =>
      p.floId.toLowerCase().includes(query) ||
      p.sourceAsset.toLowerCase().includes(query) ||
      p.tokensOwned.some((t) => t.toLowerCase().includes(query))
  );

  if (filtered.length === 0) {
    list.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  list.innerHTML = filtered
    .map((p) => {
      const canWithdraw = p.withdrawableUsd > 0;
      return `
      <li class="bond-transaction" data-id="${p.id}">
        <div class="bond-transaction__top">
          <div>
            <div class="label">FLO Address</div>
            <div class="value value--mono">${p.floId}</div>
          </div>
          <div class="flex gap-0-5 flex-wrap">
            <span class="badge">${p.sourceAsset}</span>
            <span class="badge ${canWithdraw ? "badge--green" : "badge--locked"}">
              ${canWithdraw ? "Safe Release Ready" : "Locked"}
            </span>
          </div>
        </div>

        <div class="flex-grid">
          <div>
            <div class="label">Invested (USD)</div>
            <div class="value">${formatUsd(p.investedUsd)}</div>
          </div>
          <div>
            <div class="label">USDAI Owned</div>
            <div class="value">${p.usdaiOwned.toFixed(2)} USDAI</div>
          </div>
          <div>
            <div class="label">Tokens Owned</div>
            <div class="value">${p.tokensOwned.join("<br>")}</div>
          </div>
          <div>
            <div class="label">Current Portfolio</div>
            <div class="value value--green">${formatUsd(p.portfolioUsd)}</div>
          </div>
          <div>
            <div class="label">Withdrawable</div>
            <div class="value">${formatUsd(p.withdrawableUsd)}</div>
          </div>
        </div>

        <div class="flex flex-wrap gap-0-5 align-items-center">
          <button type="button" class="button button--colored toggle-details-btn">See details</button>
          <button type="button" class="button bond-transaction__withdraw" ${canWithdraw ? "" : "disabled"}>
            Withdraw
          </button>
        </div>

        <div class="more-details flex-grid hidden">
          <div>
            <div class="label">Protected Since</div>
            <div class="value">${p.depositDate}</div>
          </div>
          <div>
            <div class="label">Allocation</div>
            <div class="value">${p.allocation}</div>
          </div>
          <div>
            <div class="label">Release Status</div>
            <div class="value">${p.releaseRule}</div>
          </div>
        </div>
      </li>`;
    })
    .join("");
}

function initEvents() {
  // Dropdown menu
  const profileBtn = $("profile_button");
  const dropdown = $("profile_dropdown");
  profileBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("hidden");
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dropdown")) {
      dropdown.classList.add("hidden");
    }
  });

  // Dark theme toggle
  const savedTheme = localStorage.getItem("pz-theme") || "light";
  document.body.dataset.theme = savedTheme;
  $("theme_toggle").checked = savedTheme === "dark";
  $("theme_toggle").addEventListener("change", (e) => {
    const theme = e.target.checked ? "dark" : "light";
    document.body.dataset.theme = theme;
    localStorage.setItem("pz-theme", theme);
  });

  // Deposit tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeDepositMode = btn.dataset.tab;
      $("tab_meme").classList.toggle("hidden", activeDepositMode !== "meme");
      $("tab_fresh").classList.toggle("hidden", activeDepositMode !== "fresh");
      $("meme_select_wrap").classList.toggle("hidden", activeDepositMode !== "meme");
    });
  });

  // Copy address buttons
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = $(btn.dataset.copyTarget);
      if (target && navigator.clipboard) {
        navigator.clipboard.writeText(target.textContent.trim());
        notify("Address copied to clipboard", "success");
      }
    });
  });

  // Search positions & '/' shortcut
  $("search_positions").addEventListener("input", (e) => {
    renderPositions(e.target.value);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement.tagName !== "INPUT") {
      e.preventDefault();
      $("search_positions").focus();
    } else if (e.key === "Escape") {
      $("withdraw_modal").classList.add("hidden");
    }
  });

  // Refresh / Sync button
  $("refresh_button").addEventListener("click", () => {
    renderPositions($("search_positions").value);
    updateSummaryStats();
    notify("Sync completed — balances up to date", "success");
  });

  // Submit sample deposit
  $("submit_protection_form").addEventListener("submit", (e) => {
    e.preventDefault();
    const floId = $("input_flo_id").value.trim();
    const usd = parseFloat($("input_usd").value);
    const asset = activeDepositMode === "meme" ? `${$("input_asset").value} → USDAI` : "Fresh USDAI";

    positions.unshift({
      id: `pz_tx_${Date.now()}`,
      floId,
      sourceAsset: asset,
      depositDate: new Date().toISOString().slice(0, 10),
      investedUsd: usd,
      usdaiOwned: usd,
      tokensOwned: pickRandomTokens(),
      portfolioUsd: usd,
      withdrawableUsd: 0,
      allocation: "USDAI Reserve + NavierStok (NS)",
      releaseRule: "Initial protection lock — awaiting safe window"
    });

    e.target.reset();
    updateSummaryStats();
    renderPositions($("search_positions").value);
    notify(`Sync completed — ${formatUsd(usd)} protected`, "success");
  });

  // Position list actions (See details & Withdraw)
  $("position_list").addEventListener("click", (e) => {
    const card = e.target.closest(".bond-transaction");
    if (!card) return;

    if (e.target.closest(".toggle-details-btn")) {
      const details = card.querySelector(".more-details");
      const btn = e.target.closest(".toggle-details-btn");
      const isHidden = details.classList.toggle("hidden");
      btn.textContent = isHidden ? "See details" : "Hide details";
    } else if (e.target.closest(".bond-transaction__withdraw")) {
      const pos = positions.find((p) => p.id === card.dataset.id);
      if (!pos || pos.withdrawableUsd <= 0) return;
      withdrawingId = pos.id;
      $("withdraw_flo_id").textContent = pos.floId;
      $("withdraw_amount_display").textContent = formatUsd(pos.withdrawableUsd);
      $("withdraw_base_display").textContent = formatUsd(pos.investedUsd);
      $("withdraw_modal").classList.remove("hidden");
    }
  });

  // Withdraw modal
  $("close_withdraw_modal").addEventListener("click", () => {
    $("withdraw_modal").classList.add("hidden");
  });
  $("withdraw_modal").addEventListener("click", (e) => {
    if (e.target === $("withdraw_modal")) {
      $("withdraw_modal").classList.add("hidden");
    }
  });
  $("withdraw_form").addEventListener("submit", (e) => {
    e.preventDefault();
    const pos = positions.find((p) => p.id === withdrawingId);
    if (!pos) return;

    const amount = pos.withdrawableUsd;
    totalOutflow += amount;
    pos.portfolioUsd = Math.max(0, pos.portfolioUsd - amount);
    pos.usdaiOwned = Math.max(0, pos.usdaiOwned - amount);
    pos.withdrawableUsd = 0;
    pos.releaseRule = "Safe withdrawal completed";

    e.target.reset();
    $("withdraw_modal").classList.add("hidden");
    updateSummaryStats();
    renderPositions($("search_positions").value);
    notify(`Withdrew ${formatUsd(amount)} to ${pos.floId.slice(0, 8)}...`, "success");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  updateSummaryStats();
  renderPositions();
  initEvents();
});
