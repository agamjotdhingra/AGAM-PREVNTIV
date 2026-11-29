/**
 * Prevntiv Dashboard Application Logic
 * Interactive handlers for all buttons, modals, vital loggers, and trend timeframes
 */

let prevntivSIInstance = null;

document.addEventListener("DOMContentLoaded", () => {
  initDonutGauge();
  initVitalCards();
  initTrendChart();
  initNavigation();
  initHeaderActions();
  initPatientProfile();
  initContributingFactors();
  initModals();
  initSpo2Screen();
  initHrvScreen();
  initTempScreen();
  initAppointmentsScreen();
  initBillingScreen();
  initActivityScreen();
  initChatScreen();
  initRecordsScreen();
  initUploadScreen();

  // Instantiate Prevntiv SI AI Layer
  prevntivSIInstance = new PrevntivSI();
});

/**
 * Toast Notification System
 */
function showToast(message, duration = 3200) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `
    <span class="w-2 h-2 rounded-full bg-[#029C6B]"></span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(12px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/**
 * 1. Donut Gauge Animation for Overall Health Score (85)
 */
function initDonutGauge() {
  const circle = document.getElementById("score-circle-progress");
  const scoreText = document.getElementById("score-number-display");
  if (!circle) return;

  const score = prevntivData.score.current;
  const radius = 70;
  const circumference = 2 * Math.PI * radius; // ~440

  circle.style.strokeDasharray = `${circumference}`;
  circle.style.strokeDashoffset = `${circumference}`;

  // Animate on load
  setTimeout(() => {
    const offset = circumference - (score / 100) * circumference;
    circle.style.strokeDashoffset = offset;
  }, 200);

  // Animate counter number
  let currentVal = 0;
  const step = () => {
    currentVal += 1;
    if (scoreText) scoreText.textContent = currentVal;
    if (currentVal < score) {
      setTimeout(step, 18);
    } else {
      if (scoreText) scoreText.textContent = score;
    }
  };
  setTimeout(step, 250);

  // Click handler for risk profile pill
  const riskPill = document.getElementById("risk-profile-pill");
  riskPill?.addEventListener("click", () => {
    openRiskModal();
  });
}

/**
 * 2. Header Navigation Buttons
 * Rule: Navigation buttons do not make further screens for them (user will provide to integrate).
 */
function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-link-btn");
  navButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const target = e.currentTarget.getAttribute("data-nav");
      
      if (target === "dashboard") {
        navigateTo("dashboard");
      } else if (target === "deleted" || target === "recently-deleted") {
        navigateTo("deleted");
      } else if (target === "upload" || target === "upload-document") {
        navigateTo("upload");
      } else if (target === "records" || target === "documents" || target === "health-records") {
        navigateTo("records");
      } else if (target === "appointments" || target === "appointment") {
        navigateTo("appointments");
      } else if (target === "billing") {
        navigateTo("billing");
      } else if (target === "vitals" || target === "spo2") {
        navigateTo("spo2");
      } else if (target === "temperature" || target === "temp") {
        navigateTo("temperature");
      } else if (target === "chat") {
        navigateTo("chat");
      } else if (target === "access" || target === "who-has-access") {
        navigateTo("access");
      } else if (target === "requests" || target === "access-requests") {
        navigateTo("requests");
      } else if (target === "manage-access" || target === "manage") {
        navigateTo("manage-access");
      } else {
        // Unknown targets fall back to the dashboard rather than a placeholder.
        navigateTo("dashboard");
      }
    });
  });
}

function setActiveNav(navId) {
  const navButtons = document.querySelectorAll(".nav-link-btn");
  navButtons.forEach(btn => {
    const target = btn.getAttribute("data-nav");
    if (target === navId) {
      btn.className = "nav-link-btn px-4 py-1.5 rounded-full bg-[#029C6B] text-white font-semibold text-sm transition-all shadow-sm";
    } else {
      btn.className = "nav-link-btn px-3 py-1.5 rounded-full text-slate-500 hover:text-slate-800 font-medium text-sm transition-all";
    }
  });
}

/**
 * 3. Header Action Buttons (Notifications, Help, Settings, Profile)
 */
function initHeaderActions() {
  // Notifications Button
  const notifBtn = document.getElementById("notif-trigger-btn");
  const notifDropdown = document.getElementById("notif-dropdown");
  notifBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    notifDropdown?.classList.toggle("hidden");
  });

  // Close dropdown on outside click
  document.addEventListener("click", (e) => {
    if (!notifDropdown?.contains(e.target) && !notifBtn?.contains(e.target)) {
      notifDropdown?.classList.add("hidden");
    }
  });

  // Mark all read button
  document.getElementById("mark-all-read-btn")?.addEventListener("click", () => {
    prevntivData.notifications.forEach(n => n.read = true);
    document.querySelectorAll(".notif-unread-dot").forEach(el => el.remove());
    const badge = document.getElementById("notif-badge-count");
    if (badge) badge.style.display = "none";
    showToast("All notifications marked as read.");
  });

  // Help Button
  document.getElementById("help-trigger-btn")?.addEventListener("click", () => {
    openModal("help-modal");
  });

  // Settings Button
  document.getElementById("settings-trigger-btn")?.addEventListener("click", () => {
    openModal("settings-modal");
  });

  // Profile Avatar Button
  document.getElementById("profile-trigger-btn")?.addEventListener("click", () => {
    openModal("patient-details-modal");
  });

  // Last Updated Refresh Button
  document.getElementById("refresh-last-updated-btn")?.addEventListener("click", () => {
    const icon = document.getElementById("refresh-icon");
    if (icon) icon.classList.add("animate-spin");
    showToast("Synchronizing clinical records with cloud gateway...");
    setTimeout(() => {
      if (icon) icon.classList.remove("animate-spin");
      showToast("Health metrics up to date (26 June 2026).");
      if (prevntivSIInstance) prevntivSIInstance.renderOnScreenSummary(true);
    }, 800);
  });
}

/**
 * 4. Patient Profile Details Section
 */
function initPatientProfile() {
  // Details green link button
  document.getElementById("patient-profile-details-btn")?.addEventListener("click", () => {
    openModal("patient-details-modal");
  });

  // Clickable Patient ID Copy
  const idBadge = document.getElementById("patient-id-badge");
  idBadge?.addEventListener("click", () => {
    navigator.clipboard.writeText(prevntivData.patient.id).then(() => {
      showToast(`Copied ${prevntivData.patient.id} to clipboard!`);
    }).catch(() => {
      showToast(`Patient ID: ${prevntivData.patient.id}`);
    });
  });
}

/**
 * 5. Contributing Factors Sub-Card
 */
function initContributingFactors() {
  const items = document.querySelectorAll(".contributing-factor-row");
  items.forEach(item => {
    item.addEventListener("click", (e) => {
      const factorId = e.currentTarget.getAttribute("data-factor");
      const factor = prevntivData.score.contributingFactors.find(f => f.id === factorId);
      if (factor) {
        openFactorModal(factor);
      }
    });
  });
}

function openFactorModal(factor) {
  const modal = document.getElementById("factor-details-modal");
  if (!modal) return;

  document.getElementById("factor-modal-title").textContent = factor.name;
  document.getElementById("factor-modal-percentage").textContent = `${factor.percentage}%`;
  document.getElementById("factor-modal-status").textContent = factor.status;
  document.getElementById("factor-modal-desc").textContent = factor.description;
  document.getElementById("factor-modal-rec").textContent = factor.recommendation;

  const progressBar = document.getElementById("factor-modal-bar");
  if (progressBar) progressBar.style.width = `${factor.percentage}%`;

  openModal("factor-details-modal");
}

function openRiskModal() {
  openModal("risk-stratification-modal");
}

/**
 * 6. Recent Vitals Cards & Live Logger
 */
function initVitalCards() {
  const cards = document.querySelectorAll(".vital-card");
  cards.forEach(card => {
    card.addEventListener("click", (e) => {
      const vitalKey = e.currentTarget.getAttribute("data-vital");
      // As requested: "replace the blood pressure vital with Records which basically shows all the documents of the patient. this dashboard must open when the button of activity level screen is clicked."
      if (vitalKey === "records" || vitalKey === "documents") {
        navigateTo("records");
        return;
      }
      // As requested: "this dashboard must open when the button of activity level screen is clicked."
      if (vitalKey === "activity" || vitalKey === "activityLevel") {
        navigateTo("activity");
        return;
      }
      // Open billing screen if billing vital/button is clicked
      if (vitalKey === "billing") {
        navigateTo("billing");
        return;
      }
      // As requested: "this dashboard must open when the vital of Appointments screen screen is clicked."
      if (vitalKey === "appointments" || vitalKey === "appointment") {
        navigateTo("appointments");
        return;
      }
      // As requested: "this dashboard must open when the vital of SPO2 is clicked."
      if (vitalKey === "spo2") {
        navigateTo("spo2");
        return;
      }
      // As requested: "this dashboard must open when the vital of Heart Rate Variability screen is clicked."
      if (vitalKey === "heartRate" || vitalKey === "hrv") {
        navigateTo("hrv");
        return;
      }
      // As requested: "this dashboard must open when the vital of Body temperature screen is clicked."
      if (vitalKey === "temperature" || vitalKey === "temp") {
        navigateTo("temperature");
        return;
      }
      const vitalObj = prevntivData.vitals[vitalKey];
      if (vitalObj) {
        openVitalModal(vitalObj);
      }
    });
  });

  // Log new vital button
  document.getElementById("log-vital-btn")?.addEventListener("click", () => {
    openModal("log-vital-modal");
  });

  // Vital form submission
  document.getElementById("log-vital-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    handleVitalSubmission();
  });
}

function openVitalModal(vital) {
  const modal = document.getElementById("vital-inspector-modal");
  if (!modal) return;

  document.getElementById("vim-label").textContent = vital.label;
  document.getElementById("vim-value").textContent = `${vital.value} ${vital.unit}`;
  document.getElementById("vim-status").textContent = vital.status;
  document.getElementById("vim-target").textContent = vital.clinicalTarget;
  document.getElementById("vim-method").textContent = vital.measurementMethod;
  document.getElementById("vim-time").textContent = vital.measuredAt;
  document.getElementById("vim-interpretation").textContent = vital.interpretation;

  // Render mini history table
  const historyContainer = document.getElementById("vim-history-rows");
  if (historyContainer) {
    historyContainer.innerHTML = vital.history.map(h => `
      <div class="flex items-center justify-between py-2 border-b border-slate-100 text-xs">
        <span class="text-slate-500 font-medium">${h.date}</span>
        <span class="text-slate-900 font-semibold">${h.value} ${vital.unit}</span>
      </div>
    `).join('');
  }

  openModal("vital-inspector-modal");
}

function handleVitalSubmission() {
  const vitalType = document.getElementById("lv-type").value;
  const valueInput = document.getElementById("lv-val").value.trim();

  if (!valueInput) {
    showToast("Please enter a valid measurement.");
    return;
  }

  if (vitalType === "bloodPressure") {
    prevntivData.vitals.bloodPressure.value = valueInput;
    const parts = valueInput.split('/');
    if (parts.length === 2) {
      prevntivData.vitals.bloodPressure.systolic = parseInt(parts[0]);
      prevntivData.vitals.bloodPressure.diastolic = parseInt(parts[1]);
    }
    document.getElementById("val-bp").textContent = valueInput;
  } else if (vitalType === "activity" || vitalType === "activityLevel") {
    prevntivData.vitals.activity.value = valueInput;
    const actEl = document.getElementById("val-activity");
    if (actEl) actEl.textContent = valueInput;
  } else if (vitalType === "heartRate") {
    prevntivData.vitals.heartRate.value = valueInput;
    document.getElementById("val-hr").textContent = valueInput;
  } else if (vitalType === "temperature") {
    prevntivData.vitals.temperature.value = valueInput;
    document.getElementById("val-temp").textContent = valueInput;
  } else if (vitalType === "spo2") {
    prevntivData.vitals.spo2.value = valueInput;
    document.getElementById("val-spo2").textContent = valueInput;
  }

  closeModal("log-vital-modal");
  showToast(`Updated ${vitalType.toUpperCase()} to ${valueInput}!`);

  // Re-run Prevntiv SI summary
  if (prevntivSIInstance) {
    prevntivSIInstance.renderOnScreenSummary(true);
  }
}

/**
 * 7. 6-Month Vitality Trend Chart (Day / Week / Month)
 */
function initTrendChart() {
  // Capsule Buttons
  const toggleBtns = document.querySelectorAll(".timeframe-toggle-btn");
  toggleBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const tf = e.currentTarget.getAttribute("data-timeframe");
      setTimeframe(tf);
    });
  });

  renderTrendBars("Month");
}

function setTimeframe(tf) {
  prevntivData.trends.activeTimeframe = tf;

  // Update button active styles
  const toggleBtns = document.querySelectorAll(".timeframe-toggle-btn");
  toggleBtns.forEach(btn => {
    const cur = btn.getAttribute("data-timeframe");
    if (cur === tf) {
      btn.className = "timeframe-toggle-btn px-3.5 py-1 text-xs font-semibold rounded-full bg-[#029C6B] text-white shadow-sm transition-all";
    } else {
      btn.className = "timeframe-toggle-btn px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-full transition-all";
    }
  });

  // Update subtitle
  const sub = document.getElementById("trend-subtitle-text");
  if (sub && prevntivData.trends[tf]) {
    sub.textContent = prevntivData.trends[tf].subtitle;
  }

  renderTrendBars(tf);
  showToast(`Switched Vitality Trend timeframe to: ${tf}`);
}

function renderTrendBars(timeframe) {
  const container = document.getElementById("trend-bars-container");
  if (!container) return;

  const trendObj = prevntivData.trends[timeframe];
  if (!trendObj) return;

  const maxVal = 100;
  const chartHeightPx = 175;

  container.innerHTML = trendObj.data.map(item => {
    const isProjected = item.type === "projected";
    const heightPx = Math.round((item.value / maxVal) * chartHeightPx);
    const barClass = isProjected ? "chart-bar-projected" : "chart-bar";
    const labelColor = item.highlight ? "text-[#029C6B] font-extrabold" : "text-slate-500 font-medium";

    const showVal = (isProjected && timeframe === 'Month') ? '&nbsp;' : item.value;

    return `
      <div class="chart-bar-container" data-bar-label="${item.label}">
        <!-- Tooltip -->
        <div class="chart-tooltip">
          <strong>${item.label}</strong>: ${item.value}/100 (${isProjected ? 'Projected Target' : 'Recorded'})
          <div class="text-[10px] text-slate-300 font-normal mt-0.5">${item.note}</div>
        </div>

        <!-- Value Label -->
        <span class="chart-value-label">${showVal}</span>

        <!-- Bar Element -->
        <div class="${barClass}" style="height: ${heightPx}px;" title="${item.label}: ${item.value}"></div>

        <!-- Month/Day Label -->
        <span class="text-xs mt-2.5 ${labelColor}">${item.label}</span>
      </div>
    `;
  }).join('');
}

/**
 * 8. Modal Window Infrastructure
 */
function initModals() {
  document.querySelectorAll(".modal-close-trigger").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const modal = e.currentTarget.closest(".modal-root");
      if (modal) modal.classList.add("hidden");
      document.body.style.overflow = "";
    });
  });

  document.querySelectorAll(".modal-root").forEach(modal => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        modal.classList.add("hidden");
        document.body.style.overflow = "";
      }
    });
  });
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

/**
 * 9. Navigation Router between Main Dashboard, SpO2 Dashboard, Heart Rate Details (HRV), and Body Temperature
 */
function navigateTo(viewName, entityId) {
  const dashboardView = document.getElementById("dashboard-view");
  const spo2View = document.getElementById("spo2-view");
  const hrvView = document.getElementById("hrv-view");
  const tempView = document.getElementById("temp-view");
  const appointmentsView = document.getElementById("appointments-view");
  const billingView = document.getElementById("billing-view");
  const activityView = document.getElementById("activity-view");
  const chatView = document.getElementById("chat-view");
  const recordsView = document.getElementById("records-view");
  const uploadView = document.getElementById("upload-view");
  const deletedView = document.getElementById("deleted-view");
  const accessView = document.getElementById("access-view");
  const manageAccessView = document.getElementById("manage-access-view");
  const requestsView = document.getElementById("requests-view");
  const howlongView = document.getElementById("howlong-view");
  const accessLogView = document.getElementById("access-log-view");
  const headerNavMain = document.getElementById("header-nav-main");
  const headerNavSpo2 = document.getElementById("header-nav-spo2");
  const headerNavHrv = document.getElementById("header-nav-hrv");
  const headerNavTemp = document.getElementById("header-nav-temp");
  const headerNavAppointments = document.getElementById("header-nav-appointments");
  const headerNavBilling = document.getElementById("header-nav-billing");
  const headerNavActivity = document.getElementById("header-nav-activity");
  const headerNavChat = document.getElementById("header-nav-chat");
  const headerNavRecords = document.getElementById("header-nav-records");
  const siContextBadge = document.getElementById("si-context-patient");

  const allViews = [
    dashboardView, spo2View, hrvView, tempView, appointmentsView, billingView,
    activityView, chatView, recordsView, uploadView, deletedView, accessView, manageAccessView, requestsView, howlongView, accessLogView
  ];
  allViews.forEach(v => v?.classList.add("hidden"));

  if (viewName === "access-log" || viewName === "log" || viewName === "audit-log") {
    accessLogView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Access Activity Log & Record Audits";
    }

    document.title = "Prevntiv | Access Log";
    window.location.hash = "access-log";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Access Activity Log");

    setTimeout(() => {
      renderAccessLogScreen(entityId);
    }, 60);
  } else if (viewName === "how-long" || viewName === "for-how-long") {
    howlongView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Access Duration & Offline Permissions";
    }

    document.title = "Prevntiv | For How Long";
    window.location.hash = "how-long";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Access Duration Settings");

    setTimeout(() => {
      renderHowLongScreen(entityId);
    }, 60);
  } else if (viewName === "requests" || viewName === "access-requests") {
    requestsView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Pending Healthcare Access Requests";
    }

    document.title = "Prevntiv | Access Requests";
    window.location.hash = "requests";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Access Requests");

    setTimeout(() => {
      renderAccessRequestsScreen();
    }, 60);
  } else if (viewName === "manage-access" || viewName === "manage") {
    manageAccessView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    const targetId = entityId || activeManagedEntityId || "access-1";
    activeManagedEntityId = targetId;

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Granular Authority Access Permissions";
    }

    document.title = "Prevntiv | Manage Healthcare Authority Access";
    window.location.hash = "manage-access";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Access Permissions Management");

    setTimeout(() => {
      renderManageAccessScreen(targetId);
    }, 60);
  } else if (viewName === "access" || viewName === "who-has-access") {
    accessView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Medical Access Governance (3 Authorized Entities)";
    }

    document.title = "Prevntiv | Who Has Access";
    window.location.hash = "access";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Who Has Access Management");

    setTimeout(() => {
      renderAccessScreenCards();
    }, 60);
  } else if (viewName === "deleted" || viewName === "recently-deleted") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    deletedView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Recently Deleted (30-day Enclave)";
    }

    document.title = "Prevntiv | Recently Deleted Documents";
    window.location.hash = "deleted";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Recently Deleted Documents");

    setTimeout(() => {
      renderDeletedScreenList();
    }, 60);
  } else if (viewName === "upload" || viewName === "upload-document") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    uploadView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Upload Document · ABDM Enclave";
    }

    document.title = "Prevntiv | Upload a Document";
    window.location.hash = "upload";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Document Upload Enclave");

    setTimeout(() => {
      goToUploadStep(1);
      renderStagedUploads();
    }, 60);
  } else if (viewName === "records" || viewName === "documents") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    recordsView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · 12 Encrypted Documents · 42.8 MB / 500 MB (9%)";
    }

    document.title = "Prevntiv | My Documents & Medical Records";
    window.location.hash = "records";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened My Documents & Health Records");

    setTimeout(() => {
      renderRecordsList();
    }, 60);
  } else if (viewName === "chat") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    chatView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavChat?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Dr. Aditi Sharma · Cardiology Consultation Active";
    }

    document.title = "Prevntiv | Clinical Consultation Chat";
    window.location.hash = "chat";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Clinical Consultation Chat");

    setTimeout(() => {
      renderChatDoctorsList();
      renderActiveChat();
      renderCarePlan();
    }, 60);
  } else if (viewName === "activity" || viewName === "activitylevel") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    activityView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavActivity?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Ray / RS · Avg 482 kcal · 96% Daily Goal Met";
    }

    document.title = "Prevntiv | Activity Level Details";
    window.location.hash = "activity";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Activity Level Details");

    setTimeout(() => {
      updateActivityChart(prevntivData.activityDashboard?.trends?.activeTimeframe || "Daily");
      renderActivityReadings();
      renderActivityDonut();
      renderActivityGoals();
    }, 120);
  } else if (viewName === "spo2") {
    dashboardView?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    spo2View?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavSpo2?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Ray · SpO2 98% (Normal: 95%–100%)";
    }

    document.title = "Prevntiv | SpO2 Telemetry Dashboard";
    window.location.hash = "spo2";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened SpO₂ Telemetry Dashboard");

    setTimeout(() => {
      updateSpo2Chart(prevntivData.spo2Dashboard.trends.activeTimeframe || "Hourly");
    }, 120);
  } else if (viewName === "hrv" || viewName === "heartrate") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    hrvView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavHrv?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Ray / RS · Avg HR 72 bpm · HRV Stable (65% Resting Zone)";
    }

    document.title = "Prevntiv | Heart Rate Details & HRV Dashboard";
    window.location.hash = "hrv";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Heart Rate Variability Dashboard");

    setTimeout(() => {
      updateHrvChart(prevntivData.hrvDashboard.trends.activeTimeframe || "Daily");
    }, 120);
  } else if (viewName === "temperature" || viewName === "temp") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    tempView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavTemp?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Ray · Avg Temp 98.9°F · Basal Stability";
    }

    document.title = "Prevntiv | Body Temperature Dashboard";
    window.location.hash = "temperature";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Body Temperature Dashboard");

    setTimeout(() => {
      updateTempChart(prevntivData.temperatureDashboard.trends.activeTimeframe || "Hourly");
    }, 120);
  } else if (viewName === "appointments" || viewName === "appointment") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    appointmentsView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavAppointments?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Ray · 2 Scheduled Consultations · Cardiology & Dermatology";
    }

    document.title = "Prevntiv | Your Appointments";
    window.location.hash = "appointments";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Appointments Dashboard");

    setTimeout(() => {
      renderAppointmentsTable();
    }, 60);
  } else if (viewName === "billing") {
    dashboardView?.classList.add("hidden");
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    billingView?.classList.remove("hidden");

    headerNavMain?.classList.add("hidden");
    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavBilling?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · Outstanding Balance: Rs. 4,500 · 85 Health Score";
    }

    document.title = "Prevntiv | Billing & Health Overview";
    window.location.hash = "billing";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Opened Billing & Health Overview");
  } else {
    spo2View?.classList.add("hidden");
    hrvView?.classList.add("hidden");
    tempView?.classList.add("hidden");
    appointmentsView?.classList.add("hidden");
    billingView?.classList.add("hidden");
    activityView?.classList.add("hidden");
    chatView?.classList.add("hidden");
    recordsView?.classList.add("hidden");
    uploadView?.classList.add("hidden");
    deletedView?.classList.add("hidden");
    accessView?.classList.add("hidden");
    dashboardView?.classList.remove("hidden");

    headerNavSpo2?.classList.add("hidden");
    headerNavHrv?.classList.add("hidden");
    headerNavTemp?.classList.add("hidden");
    headerNavAppointments?.classList.add("hidden");
    headerNavBilling?.classList.add("hidden");
    headerNavActivity?.classList.add("hidden");
    headerNavChat?.classList.add("hidden");
    headerNavRecords?.classList.add("hidden");
    headerNavMain?.classList.remove("hidden");

    if (siContextBadge) {
      siContextBadge.textContent = "Priya Sharma · 85 Overall Score";
    }

    document.title = "Prevntiv | Patient Health Dashboard";
    window.location.hash = "dashboard";
    window.scrollTo({ top: 0, behavior: "smooth" });

    showToast("Viewing Main Patient Dashboard");
  }
}
window.navigateTo = navigateTo;

/**
 * 10. SpO2 Dashboard Screen Interactivity
 */
let spo2ReadingsExpanded = false;

function initSpo2Screen() {
  // Timeframe capsule selector
  const tfBtns = document.querySelectorAll(".spo2-timeframe-btn");
  tfBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const tf = e.currentTarget.getAttribute("data-tf");
      setSpo2Timeframe(tf);
    });
  });

  // Export dropdown
  const exportBtn = document.getElementById("spo2-export-btn");
  const exportMenu = document.getElementById("spo2-export-menu");
  exportBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    exportMenu?.classList.toggle("hidden");
  });

  // Chart type dropdown
  const chartTypeBtn = document.getElementById("spo2-chart-type-btn");
  const chartTypeMenu = document.getElementById("spo2-chart-type-menu");
  chartTypeBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    chartTypeMenu?.classList.toggle("hidden");
  });

  // Date picker dropdown
  const dateBtn = document.getElementById("spo2-date-btn");
  const dateMenu = document.getElementById("spo2-date-menu");
  dateBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    dateMenu?.classList.toggle("hidden");
  });

  // Global click outside to dismiss popups
  document.addEventListener("click", (e) => {
    if (!exportBtn?.contains(e.target) && !exportMenu?.contains(e.target)) {
      exportMenu?.classList.add("hidden");
    }
    if (!chartTypeBtn?.contains(e.target) && !chartTypeMenu?.contains(e.target)) {
      chartTypeMenu?.classList.add("hidden");
    }
    if (!dateBtn?.contains(e.target) && !dateMenu?.contains(e.target)) {
      dateMenu?.classList.add("hidden");
    }
  });

  // View All Readings toggle
  document.getElementById("spo2-toggle-readings-btn")?.addEventListener("click", () => {
    toggleSpo2Readings();
  });

  // Setup tooltips on SVG dots
  setupSpo2DotTooltips();

  // Listen for hash route on load and on change
  window.addEventListener("hashchange", checkHashRoute);
  checkHashRoute();
}

function checkHashRoute() {
  if (window.location.hash.startsWith("#access-log") || window.location.hash.startsWith("#log") || window.location.hash.startsWith("#audit-log")) {
    navigateTo("access-log");
  } else if (window.location.hash.startsWith("#how-long") || window.location.hash.startsWith("#for-how-long")) {
    navigateTo("how-long");
  } else if (window.location.hash.startsWith("#requests") || window.location.hash.startsWith("#access-requests")) {
    navigateTo("requests");
  } else if (window.location.hash.startsWith("#manage-access") || window.location.hash.startsWith("#manage")) {
    navigateTo("manage-access");
  } else if (window.location.hash === "#access" || window.location.hash === "#who-has-access") {
    navigateTo("access");
  } else if (window.location.hash === "#deleted" || window.location.hash === "#recently-deleted") {
    navigateTo("deleted");
  } else if (window.location.hash === "#upload-details" || window.location.hash === "#upload-step-2") {
    navigateTo("upload");
    setTimeout(() => goToUploadStep(2), 50);
  } else if (window.location.hash === "#upload" || window.location.hash === "#upload-document") {
    navigateTo("upload");
  } else if (window.location.hash === "#records" || window.location.hash === "#documents") {
    navigateTo("records");
  } else if (window.location.hash === "#chat") {
    navigateTo("chat");
  } else if (window.location.hash === "#activity" || window.location.hash === "#activitylevel") {
    navigateTo("activity");
  } else if (window.location.hash === "#spo2") {
    navigateTo("spo2");
  } else if (window.location.hash === "#hrv" || window.location.hash === "#heartrate") {
    navigateTo("hrv");
  } else if (window.location.hash === "#temperature" || window.location.hash === "#temp") {
    navigateTo("temperature");
  } else if (window.location.hash === "#appointments" || window.location.hash === "#appointment") {
    navigateTo("appointments");
  } else if (window.location.hash === "#billing") {
    navigateTo("billing");
  } else if (window.location.hash === "#dashboard") {
    navigateTo("dashboard");
  }
}

function setSpo2Timeframe(tf) {
  const trendData = prevntivData.spo2Dashboard.trends[tf];
  if (!trendData) return;

  prevntivData.spo2Dashboard.trends.activeTimeframe = tf;

  // Update button active styles
  document.querySelectorAll(".spo2-timeframe-btn").forEach(btn => {
    const cur = btn.getAttribute("data-tf");
    if (cur === tf) {
      btn.className = "spo2-timeframe-btn px-3 py-1 text-xs font-semibold rounded-lg bg-white text-[#0F172A] shadow-sm transition-all";
    } else {
      btn.className = "spo2-timeframe-btn px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-lg transition-all";
    }
  });

  updateSpo2Chart(tf);
  showToast(`Updated SpO₂ Trend: ${tf} View`);
}

function updateSpo2Chart(tf) {
  const trendData = prevntivData.spo2Dashboard.trends[tf];
  if (!trendData) return;

  const pathEl = document.getElementById("spo2-curve-path");
  const areaEl = document.getElementById("spo2-curve-area");
  const dotsGroup = document.getElementById("spo2-dots-group");
  const xAxis = document.getElementById("spo2-x-axis");

  if (pathEl) pathEl.setAttribute("d", trendData.svgPath);
  if (areaEl) areaEl.setAttribute("d", trendData.svgArea);

  if (xAxis && trendData.labels) {
    xAxis.innerHTML = trendData.labels.map(l => `<span>${l}</span>`).join('');
  }

  if (dotsGroup && trendData.points) {
    dotsGroup.innerHTML = trendData.points.map(pt => `
      <circle cx="${pt.x}" cy="${pt.y}" class="spo2-chart-dot" data-point="${pt.time}: ${pt.val}%"></circle>
    `).join('');
    setupSpo2DotTooltips();
  }
}

function setupSpo2DotTooltips() {
  document.querySelectorAll(".spo2-chart-dot").forEach(dot => {
    dot.addEventListener("mouseenter", (e) => {
      const info = e.currentTarget.getAttribute("data-point");
      showToast(`SpO₂ Telemetry: ${info}`, 1800);
    });
  });
}

function setSpo2ChartType(type) {
  const label = document.getElementById("spo2-chart-type-label");
  const area = document.getElementById("spo2-curve-area");
  const menu = document.getElementById("spo2-chart-type-menu");
  menu?.classList.add("hidden");

  if (type === "area") {
    if (label) label.textContent = "Spline Area";
    if (area) area.style.opacity = "1";
    showToast("Chart Mode: Spline Area Fill");
  } else {
    if (label) label.textContent = "Line Chart";
    if (area) area.style.opacity = "0.35";
    showToast("Chart Mode: Line Chart Curve");
  }
}
window.setSpo2ChartType = setSpo2ChartType;

function selectSpo2Date(dateStr) {
  const label = document.getElementById("spo2-selected-date");
  const menu = document.getElementById("spo2-date-menu");
  if (label) label.textContent = dateStr;
  menu?.classList.add("hidden");
  showToast(`Filtered SpO₂ telemetry by date: ${dateStr}`);
}
window.selectSpo2Date = selectSpo2Date;

function exportSpo2Data(type) {
  const menu = document.getElementById("spo2-export-menu");
  menu?.classList.add("hidden");

  if (type === "csv") {
    let csvContent = "data:text/csv;charset=utf-8,Time,SpO2_Percentage,Status,Source\n";
    prevntivData.spo2Dashboard.recentReadings.forEach(r => {
      csvContent += `${r.time},${r.value},${r.status},${r.source}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `spo2_telemetry_report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Downloaded SpO₂ CSV Telemetry Data");
  } else if (type === "pdf") {
    showToast("Preparing SpO₂ Clinical Brief for Print/PDF...");
    setTimeout(() => window.print(), 350);
  }
}
window.exportSpo2Data = exportSpo2Data;

function toggleSpo2Readings() {
  const tbody = document.getElementById("spo2-readings-tbody");
  const btn = document.getElementById("spo2-toggle-readings-btn");
  if (!tbody || !btn) return;

  if (!spo2ReadingsExpanded) {
    const extendedHtml = prevntivData.spo2Dashboard.extendedReadings.map(r => `
      <tr class="table-row-hover bg-slate-50/60">
        <td class="py-3 px-2 font-medium text-slate-700">${r.time}</td>
        <td class="py-3 px-2 font-bold text-slate-900">${r.value}</td>
        <td class="py-3 px-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span class="w-2 h-2 rounded-full" style="background-color: ${r.statusColor}"></span>
            ${r.status}
          </span>
        </td>
        <td class="py-3 px-2 text-slate-500 font-medium">${r.source}</td>
      </tr>
    `).join('');
    tbody.insertAdjacentHTML("beforeend", extendedHtml);
    btn.textContent = "Show Less Readings";
    spo2ReadingsExpanded = true;
    showToast("Expanded full 24-hour reading history");
  } else {
    const initialRows = prevntivData.spo2Dashboard.recentReadings.map(r => `
      <tr class="table-row-hover">
        <td class="py-3 px-2 font-medium text-slate-700">${r.time}</td>
        <td class="py-3 px-2 font-bold text-slate-900">${r.value}</td>
        <td class="py-3 px-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span class="w-2 h-2 rounded-full" style="background-color: ${r.statusColor}"></span>
            ${r.status}
          </span>
        </td>
        <td class="py-3 px-2 text-slate-500 font-medium">${r.source}</td>
      </tr>
    `).join('');
    tbody.innerHTML = initialRows;
    btn.textContent = "View All Readings";
    spo2ReadingsExpanded = false;
  }
}

/**
 * 11. Heart Rate Details / Heart Rate Variability (HRV) Dashboard Interactivity
 */
let hrvReadingsExpanded = false;

function initHrvScreen() {
  // Timeframe capsule selector (Hourly, Daily, Weekly, Monthly)
  const tfBtns = document.querySelectorAll(".hrv-timeframe-btn");
  tfBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const tf = e.currentTarget.getAttribute("data-tf");
      setHrvTimeframe(tf);
    });
  });

  // Chart type dropdown
  const chartTypeBtn = document.getElementById("hrv-chart-type-btn");
  const chartTypeMenu = document.getElementById("hrv-chart-type-menu");
  chartTypeBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    chartTypeMenu?.classList.toggle("hidden");
  });

  // Date range picker dropdown
  const dateBtn = document.getElementById("hrv-date-btn");
  const dateMenu = document.getElementById("hrv-date-menu");
  dateBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    dateMenu?.classList.toggle("hidden");
  });

  // Global click outside to dismiss popups
  document.addEventListener("click", (e) => {
    if (!chartTypeBtn?.contains(e.target) && !chartTypeMenu?.contains(e.target)) {
      chartTypeMenu?.classList.add("hidden");
    }
    if (!dateBtn?.contains(e.target) && !dateMenu?.contains(e.target)) {
      dateMenu?.classList.add("hidden");
    }
  });

  // View All Readings toggle
  document.getElementById("hrv-toggle-readings-btn")?.addEventListener("click", () => {
    toggleHrvReadings();
  });

  // Setup tooltips on SVG dots
  setupHrvDotTooltips();
}

function setHrvTimeframe(tf) {
  const trendData = prevntivData.hrvDashboard.trends[tf];
  if (!trendData) return;

  prevntivData.hrvDashboard.trends.activeTimeframe = tf;

  // Update button active styles
  document.querySelectorAll(".hrv-timeframe-btn").forEach(btn => {
    const cur = btn.getAttribute("data-tf");
    if (cur === tf) {
      btn.className = "hrv-timeframe-btn px-3 py-1 text-xs font-semibold rounded-lg bg-white text-[#0F172A] shadow-sm transition-all";
    } else {
      btn.className = "hrv-timeframe-btn px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-lg transition-all";
    }
  });

  updateHrvChart(tf);
  showToast(`Updated Heart Rate Trend: ${tf} View`);
}

function updateHrvChart(tf) {
  const trendData = prevntivData.hrvDashboard.trends[tf];
  if (!trendData) return;

  const pathEl = document.getElementById("hrv-curve-path");
  const areaEl = document.getElementById("hrv-curve-area");
  const dotsGroup = document.getElementById("hrv-dots-group");
  const xAxis = document.getElementById("hrv-x-axis");

  if (pathEl) pathEl.setAttribute("d", trendData.svgPath);
  if (areaEl) areaEl.setAttribute("d", trendData.svgArea);

  if (xAxis && trendData.labels) {
    xAxis.innerHTML = trendData.labels.map(l => `<span>${l}</span>`).join('');
  }

  if (dotsGroup && trendData.points) {
    dotsGroup.innerHTML = trendData.points.map(pt => `
      <circle cx="${pt.x}" cy="${pt.y}" class="spo2-chart-dot hrv-chart-dot" data-point="${pt.date || pt.time}: ${pt.val} bpm"></circle>
    `).join('');
    setupHrvDotTooltips();
  }
}

function setupHrvDotTooltips() {
  document.querySelectorAll(".hrv-chart-dot").forEach(dot => {
    dot.addEventListener("mouseenter", (e) => {
      const info = e.currentTarget.getAttribute("data-point");
      showToast(`Heart Rate Telemetry: ${info}`, 1800);
    });
  });
}

function setHrvChartType(type) {
  const label = document.getElementById("hrv-chart-type-label");
  const area = document.getElementById("hrv-curve-area");
  const menu = document.getElementById("hrv-chart-type-menu");
  menu?.classList.add("hidden");

  if (type === "area") {
    if (label) label.textContent = "Spline Area";
    if (area) area.style.opacity = "1";
    showToast("Chart Mode: Spline Area Fill");
  } else {
    if (label) label.textContent = "Line Chart";
    if (area) area.style.opacity = "0.35";
    showToast("Chart Mode: Line Chart Curve");
  }
}
window.setHrvChartType = setHrvChartType;

function selectHrvDate(dateStr) {
  const label = document.getElementById("hrv-selected-date");
  const menu = document.getElementById("hrv-date-menu");
  if (label) label.textContent = dateStr;
  menu?.classList.add("hidden");
  showToast(`Filtered Heart Rate telemetry: ${dateStr}`);
}
window.selectHrvDate = selectHrvDate;

function toggleHrvReadings() {
  const tbody = document.getElementById("hrv-readings-tbody");
  const btn = document.getElementById("hrv-toggle-readings-btn");
  if (!tbody || !btn) return;

  if (!hrvReadingsExpanded) {
    const extendedHtml = prevntivData.hrvDashboard.extendedReadings.map(r => `
      <tr class="table-row-hover bg-slate-50/60">
        <td class="py-3 px-2 font-medium text-slate-700">${r.time}</td>
        <td class="py-3 px-2 font-bold text-slate-900">${r.hr}</td>
        <td class="py-3 px-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span class="w-2 h-2 rounded-full" style="background-color: ${r.statusColor}"></span>
            ${r.status}
          </span>
        </td>
        <td class="py-3 px-2 text-slate-500 font-medium">${r.source}</td>
      </tr>
    `).join('');
    tbody.insertAdjacentHTML("beforeend", extendedHtml);
    btn.textContent = "Show Less Readings";
    hrvReadingsExpanded = true;
    showToast("Expanded full 7-day reading history");
  } else {
    const initialRows = prevntivData.hrvDashboard.recentReadings.map(r => `
      <tr class="table-row-hover">
        <td class="py-3 px-2 font-medium text-slate-700">${r.time}</td>
        <td class="py-3 px-2 font-bold text-slate-900">${r.hr}</td>
        <td class="py-3 px-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span class="w-2 h-2 rounded-full" style="background-color: ${r.statusColor}"></span>
            ${r.status}
          </span>
        </td>
        <td class="py-3 px-2 text-slate-500 font-medium">${r.source}</td>
      </tr>
    `).join('');
    tbody.innerHTML = initialRows;
    btn.textContent = "View All Readings →";
    hrvReadingsExpanded = false;
  }
}
window.toggleHrvReadings = toggleHrvReadings;

/**
 * 12. Body Temperature Dashboard Interactivity
 */
let tempReadingsExpanded = false;

function initTempScreen() {
  // Timeframe capsule selector (Hourly, Daily, Weekly, Monthly)
  const tfBtns = document.querySelectorAll(".temp-timeframe-btn");
  tfBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const tf = e.currentTarget.getAttribute("data-tf");
      setTempTimeframe(tf);
    });
  });

  // Export dropdown
  const exportBtn = document.getElementById("temp-export-btn");
  const exportMenu = document.getElementById("temp-export-menu");
  exportBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    exportMenu?.classList.toggle("hidden");
  });

  // Chart type dropdown
  const chartTypeBtn = document.getElementById("temp-chart-type-btn");
  const chartTypeMenu = document.getElementById("temp-chart-type-menu");
  chartTypeBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    chartTypeMenu?.classList.toggle("hidden");
  });

  // Date picker dropdown
  const dateBtn = document.getElementById("temp-date-btn");
  const dateMenu = document.getElementById("temp-date-menu");
  dateBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    dateMenu?.classList.toggle("hidden");
  });

  // Global click outside to dismiss popups
  document.addEventListener("click", (e) => {
    if (!exportBtn?.contains(e.target) && !exportMenu?.contains(e.target)) {
      exportMenu?.classList.add("hidden");
    }
    if (!chartTypeBtn?.contains(e.target) && !chartTypeMenu?.contains(e.target)) {
      chartTypeMenu?.classList.add("hidden");
    }
    if (!dateBtn?.contains(e.target) && !dateMenu?.contains(e.target)) {
      dateMenu?.classList.add("hidden");
    }
  });

  // View All Readings toggle
  document.getElementById("temp-toggle-readings-btn")?.addEventListener("click", () => {
    toggleTempReadings();
  });

  // Setup tooltips on SVG dots
  setupTempDotTooltips();
}

function setTempTimeframe(tf) {
  const trendData = prevntivData.temperatureDashboard.trends[tf];
  if (!trendData) return;

  prevntivData.temperatureDashboard.trends.activeTimeframe = tf;

  // Update button active styles
  document.querySelectorAll(".temp-timeframe-btn").forEach(btn => {
    const cur = btn.getAttribute("data-tf");
    if (cur === tf) {
      btn.className = "temp-timeframe-btn px-3 py-1 text-xs font-semibold rounded-lg bg-white text-[#0F172A] shadow-sm transition-all";
    } else {
      btn.className = "temp-timeframe-btn px-3 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 rounded-lg transition-all";
    }
  });

  updateTempChart(tf);
  showToast(`Updated Temperature Trend: ${tf} View`);
}

function updateTempChart(tf) {
  const trendData = prevntivData.temperatureDashboard.trends[tf];
  if (!trendData) return;

  const pathEl = document.getElementById("temp-curve-path");
  const areaEl = document.getElementById("temp-curve-area");
  const dotsGroup = document.getElementById("temp-dots-group");
  const xAxis = document.getElementById("temp-x-axis");

  if (pathEl) pathEl.setAttribute("d", trendData.svgPath);
  if (areaEl) areaEl.setAttribute("d", trendData.svgArea);

  if (xAxis && trendData.labels) {
    xAxis.innerHTML = trendData.labels.map(l => `<span>${l}</span>`).join('');
  }

  if (dotsGroup && trendData.points) {
    dotsGroup.innerHTML = trendData.points.map(pt => `
      <circle cx="${pt.x}" cy="${pt.y}" class="spo2-chart-dot temp-chart-dot" data-point="${pt.time}: ${pt.val} °F"></circle>
    `).join('');
    setupTempDotTooltips();
  }
}

function setupTempDotTooltips() {
  document.querySelectorAll(".temp-chart-dot").forEach(dot => {
    dot.addEventListener("mouseenter", (e) => {
      const info = e.currentTarget.getAttribute("data-point");
      showToast(`Temperature Telemetry: ${info}`, 1800);
    });
  });
}

function setTempChartType(type) {
  const label = document.getElementById("temp-chart-type-label");
  const area = document.getElementById("temp-curve-area");
  const menu = document.getElementById("temp-chart-type-menu");
  menu?.classList.add("hidden");

  if (type === "area") {
    if (label) label.textContent = "Spline Area";
    if (area) area.style.opacity = "1";
    showToast("Chart Mode: Spline Area Fill");
  } else {
    if (label) label.textContent = "Line Chart";
    if (area) area.style.opacity = "0.35";
    showToast("Chart Mode: Line Chart Curve");
  }
}
window.setTempChartType = setTempChartType;

function selectTempDate(dateStr) {
  const label = document.getElementById("temp-selected-date");
  const menu = document.getElementById("temp-date-menu");
  if (label) label.textContent = dateStr;
  menu?.classList.add("hidden");
  showToast(`Filtered Temperature telemetry: ${dateStr}`);
}
window.selectTempDate = selectTempDate;

function exportTempData(type) {
  const menu = document.getElementById("temp-export-menu");
  menu?.classList.add("hidden");

  if (type === "csv") {
    let csvContent = "data:text/csv;charset=utf-8,Time,Temperature,Status,Source\n";
    prevntivData.temperatureDashboard.recentReadings.forEach(r => {
      csvContent += `${r.time},${r.temp},${r.status},${r.source}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `temperature_telemetry_report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Downloaded Body Temperature CSV Report");
  } else if (type === "pdf") {
    showToast("Preparing Body Temperature Clinical Brief for Print/PDF...");
    setTimeout(() => window.print(), 350);
  }
}
window.exportTempData = exportTempData;

function toggleTempReadings() {
  const tbody = document.getElementById("temp-readings-tbody");
  const btn = document.getElementById("temp-toggle-readings-btn");
  if (!tbody || !btn) return;

  if (!tempReadingsExpanded) {
    const extendedHtml = prevntivData.temperatureDashboard.extendedReadings.map(r => `
      <tr class="table-row-hover bg-slate-50/60">
        <td class="py-3 px-2 font-medium text-slate-700">${r.time}</td>
        <td class="py-3 px-2 font-bold text-slate-900">${r.temp}</td>
        <td class="py-3 px-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span class="w-2 h-2 rounded-full" style="background-color: ${r.statusColor}"></span>
            ${r.status}
          </span>
        </td>
        <td class="py-3 px-2 text-slate-500 font-medium">${r.source}</td>
      </tr>
    `).join('');
    tbody.insertAdjacentHTML("beforeend", extendedHtml);
    btn.textContent = "Show Less Readings";
    tempReadingsExpanded = true;
    showToast("Expanded full 24-hour temperature reading history");
  } else {
    const initialRows = prevntivData.temperatureDashboard.recentReadings.map(r => `
      <tr class="table-row-hover ${r.highlighted ? 'bg-amber-50/50' : ''}">
        <td class="py-3 px-2 font-medium text-slate-700">${r.time}</td>
        <td class="py-3 px-2 font-bold ${r.highlighted ? 'text-amber-600' : 'text-slate-900'}">${r.temp}</td>
        <td class="py-3 px-2">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span class="w-2 h-2 rounded-full" style="background-color: ${r.statusColor}"></span>
            ${r.status}
          </span>
        </td>
        <td class="py-3 px-2 text-slate-500 font-medium">${r.source}</td>
      </tr>
    `).join('');
    tbody.innerHTML = initialRows;
    btn.textContent = "View All Readings";
    tempReadingsExpanded = false;
  }
}
window.toggleTempReadings = toggleTempReadings;

/**
 * 12. Appointments Screen Interactivity
 * Matching Appointments Screenshot (Your Appointments)
 */
function initAppointmentsScreen() {
  renderAppointmentsTable();

  // Book appointment form submit listener
  const form = document.getElementById("book-appointment-form");
  form?.addEventListener("submit", handleBookAppointment);
}

function renderAppointmentsTable() {
  const tbody = document.getElementById("appointments-table-body");
  if (!tbody || !prevntivData.appointmentsDashboard) return;

  const apts = prevntivData.appointmentsDashboard.appointments;
  tbody.innerHTML = apts.map(apt => {
    // Type icon
    let typeIconHtml = "";
    if (apt.consultationType.toLowerCase().includes("video")) {
      typeIconHtml = `
        <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
        </svg>
      `;
    } else if (apt.consultationType.toLowerCase().includes("chat")) {
      typeIconHtml = `
        <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
        </svg>
      `;
    } else {
      // In-person / clinic
      typeIconHtml = `
        <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
        </svg>
      `;
    }

    // Avatar
    let avatarHtml = "";
    if (apt.doctor.avatar) {
      avatarHtml = `<img src="${apt.doctor.avatar}" alt="${apt.doctor.name}" class="w-8 h-8 rounded-full object-cover shadow-sm ${apt.status === 'Cancelled' ? 'opacity-70 grayscale' : ''}">`;
    } else {
      avatarHtml = `<div class="w-8 h-8 rounded-full bg-[#E2E8F0] text-slate-600 font-semibold text-xs flex items-center justify-center">${apt.doctor.initials}</div>`;
    }

    // Status Badge
    let statusBadgeHtml = "";
    if (apt.status === "Scheduled") {
      statusBadgeHtml = `<span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#EDFAF5] text-[#029C6B]">Scheduled</span>`;
    } else if (apt.status === "Completed") {
      statusBadgeHtml = `<span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">Completed</span>`;
    } else if (apt.status === "Cancelled") {
      statusBadgeHtml = `<span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-500">Cancelled</span>`;
    } else {
      statusBadgeHtml = `<span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">${apt.status}</span>`;
    }

    // Action button
    let actionBtnHtml = "";
    if (apt.actionType === "cancel") {
      actionBtnHtml = `
        <button onclick="cancelAppointment('${apt.id}')" class="px-4 py-1.5 rounded-full border border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors focus:outline-none shadow-2xs">
          Cancel
        </button>
      `;
    } else if (apt.actionType === "canceling") {
      actionBtnHtml = `
        <button class="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-slate-300 text-slate-400 font-medium text-xs cursor-not-allowed bg-slate-50/50" disabled>
          <svg class="w-3.5 h-3.5 animate-spin text-slate-400" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
          </svg>
          <span>Canceling...</span>
        </button>
      `;
    } else if (apt.actionType === "notes") {
      actionBtnHtml = `
        <button onclick="viewAppointmentNotes('${apt.id}')" class="text-[#029C6B] hover:text-[#02855b] font-semibold text-xs hover:underline focus:outline-none">
          View Notes
        </button>
      `;
    }

    return `
      <tr class="hover:bg-slate-50/60 transition-colors">
        <!-- Date & Time -->
        <td class="py-4 px-6 whitespace-nowrap">
          <div class="font-semibold text-slate-900 text-sm">${apt.date}</div>
          <div class="text-xs text-slate-400 mt-0.5">${apt.time}</div>
        </td>

        <!-- Doctor -->
        <td class="py-4 px-6 whitespace-nowrap">
          <div class="flex items-center gap-3">
            ${avatarHtml}
            <div>
              <div class="font-semibold text-slate-900 text-sm">${apt.doctor.name}</div>
              <div class="text-xs text-slate-400">${apt.doctor.specialty}</div>
            </div>
          </div>
        </td>

        <!-- Consultation Type -->
        <td class="py-4 px-6 whitespace-nowrap">
          <div class="inline-flex items-center gap-2 ${apt.status === 'Cancelled' ? 'text-slate-400' : 'text-slate-600'} text-sm">
            ${typeIconHtml}
            <span>${apt.consultationType}</span>
          </div>
        </td>

        <!-- Status -->
        <td class="py-4 px-6 whitespace-nowrap">
          ${statusBadgeHtml}
        </td>

        <!-- Reason -->
        <td class="py-4 px-6 text-sm ${apt.status === 'Cancelled' ? 'text-slate-400' : 'text-slate-600'}">
          ${apt.reason}
        </td>

        <!-- Actions -->
        <td class="py-4 px-6 whitespace-nowrap text-right sm:text-center">
          ${actionBtnHtml}
        </td>
      </tr>
    `;
  }).join("");
}

function cancelAppointment(aptId) {
  const apt = prevntivData.appointmentsDashboard.appointments.find(a => a.id === aptId);
  if (!apt) return;

  apt.actionType = "canceling";
  apt.action = "Canceling...";
  renderAppointmentsTable();
  showToast(`Canceling consultation with ${apt.doctor.name}...`);

  setTimeout(() => {
    apt.status = "Cancelled";
    apt.actionType = null;
    apt.action = null;
    apt.reason = "Rescheduled by patient";
    renderAppointmentsTable();
    showToast(`Appointment with ${apt.doctor.name} was successfully cancelled.`);
  }, 1600);
}

function viewAppointmentNotes(aptId) {
  const apt = prevntivData.appointmentsDashboard.appointments.find(a => a.id === aptId);
  if (!apt || !apt.notes) {
    showToast("No clinical consultation notes available for this appointment.");
    return;
  }

  const notesContainer = document.getElementById("appointment-notes-modal-content");
  if (notesContainer) {
    notesContainer.innerHTML = `
      <div class="p-5 space-y-4 text-xs">
        <div class="flex items-start justify-between pb-3 border-b border-slate-100">
          <div>
            <h4 class="text-sm font-bold text-slate-900">${apt.doctor.name}</h4>
            <p class="text-xs text-slate-500">${apt.doctor.specialty} · ${apt.notes.type}</p>
          </div>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">Completed</span>
        </div>

        <div>
          <span class="text-slate-400 font-medium block mb-0.5">Date & Time</span>
          <p class="font-semibold text-slate-800">${apt.notes.consultationDate}</p>
        </div>

        <div>
          <span class="text-slate-400 font-medium block mb-0.5">Chief Complaint / Reason</span>
          <p class="text-slate-700 leading-relaxed">${apt.notes.chiefComplaint}</p>
        </div>

        <div class="p-3 rounded-xl bg-slate-50 border border-slate-100">
          <span class="text-slate-500 font-bold block mb-1">Clinical Assessment</span>
          <p class="text-slate-600 leading-relaxed">${apt.notes.assessment}</p>
        </div>

        <div class="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
          <span class="text-[#029C6B] font-bold block mb-1">Prescription & Renewal</span>
          <p class="text-emerald-900 leading-relaxed font-medium">${apt.notes.prescription}</p>
        </div>

        <div>
          <span class="text-slate-400 font-medium block mb-0.5">Follow-Up Plan</span>
          <p class="text-slate-700 leading-relaxed">${apt.notes.plan}</p>
        </div>
      </div>
    `;
  }

  openModal("appointment-notes-modal");
}

function openBookAppointmentModal() {
  openModal("book-appointment-modal");
}

function closeBookAppointmentModal() {
  closeModal("book-appointment-modal");
}

function handleBookAppointment(e) {
  e.preventDefault();
  const doctorSelect = document.getElementById("book-doc-select");
  const typeSelect = document.getElementById("book-type-select");
  const dateInput = document.getElementById("book-date-input");
  const timeInput = document.getElementById("book-time-input");
  const reasonInput = document.getElementById("book-reason-input");

  const doctorId = doctorSelect?.value || "doc-1";
  const doctorObj = prevntivData.appointmentsDashboard.doctorsList.find(d => d.id === doctorId) || {
    name: "Dr. Sarah Chen",
    specialty: "Cardiology",
    avatar: "assets/dr_chen.png",
    initials: "SC"
  };

  const consultationType = typeSelect?.value || "Video";
  const rawDate = dateInput?.value || "2026-06-30";
  const formattedDate = new Date(rawDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const time = timeInput?.value || "11:00 AM";
  const reason = reasonInput?.value || "General Health Consultation";

  const newApt = {
    id: `apt-${Date.now()}`,
    date: formattedDate,
    time: time,
    doctor: {
      name: doctorObj.name,
      specialty: doctorObj.specialty,
      avatar: doctorObj.avatar,
      initials: doctorObj.initials
    },
    consultationType: consultationType,
    typeIcon: consultationType.toLowerCase(),
    status: "Scheduled",
    statusClass: "scheduled",
    statusColor: "#029C6B",
    reason: reason,
    action: "Cancel",
    actionType: "cancel",
    notes: null
  };

  prevntivData.appointmentsDashboard.appointments.unshift(newApt);
  renderAppointmentsTable();
  closeBookAppointmentModal();
  showToast(`Appointment successfully scheduled with ${doctorObj.name} on ${formattedDate}!`);
}

window.cancelAppointment = cancelAppointment;
window.viewAppointmentNotes = viewAppointmentNotes;
window.openBookAppointmentModal = openBookAppointmentModal;
window.closeBookAppointmentModal = closeBookAppointmentModal;
window.handleBookAppointment = handleBookAppointment;
window.initAppointmentsScreen = initAppointmentsScreen;

/**
 * 13. Billing & Clinical Overview Screen Interactivity
 * Matching Billing Screen Screenshot (media_1795328142834_3f5d038a.png)
 */
function initBillingScreen() {
  // Pay button listener
  document.getElementById("billing-pay-btn")?.addEventListener("click", () => {
    openPaymentModal();
  });

  // Annual physical book appointment listener
  document.getElementById("billing-annual-physical-btn")?.addEventListener("click", () => {
    openBookAppointmentModal();
  });
}

function openPaymentModal() {
  openModal("payment-modal");
}

function closePaymentModal() {
  closeModal("payment-modal");
}

function processPayment(method = "UPI") {
  if (!prevntivData.billingDashboard) return;

  const bd = prevntivData.billingDashboard;
  bd.billing.outstandingBalance = 0;
  bd.billing.formattedBalance = "Rs. 0";

  // Mark all transactions as PAID
  bd.billing.recentTransactions.forEach(t => {
    t.status = "PAID";
    t.statusClass = "text-emerald-600 font-bold";
  });

  // Update DOM balance display
  const balEl = document.getElementById("billing-balance-amount");
  const balStatusEl = document.getElementById("billing-balance-status");
  const payBtn = document.getElementById("billing-pay-btn");
  const tx2Status = document.getElementById("txn-status-metropolis");

  if (balEl) balEl.textContent = "Rs. 0";
  if (balStatusEl) balStatusEl.innerHTML = `<span class="inline-block mt-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">✓ All Dues Settled</span>`;
  if (payBtn) {
    payBtn.className = "inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-slate-200 text-slate-500 text-xs font-bold cursor-not-allowed";
    payBtn.disabled = true;
    payBtn.innerHTML = `<span>Paid in Full</span>`;
  }
  if (tx2Status) {
    tx2Status.textContent = "PAID";
    tx2Status.className = "text-[10px] font-bold text-emerald-600 uppercase tracking-wider";
  }

  closePaymentModal();
  showToast(`Payment of Rs. 4,500 via ${method} successful! Receipt #INV-2026-882 generated.`);

  if (prevntivSIInstance) {
    prevntivSIInstance.chatHistory.push({
      sender: "si",
      time: "Just now",
      text: `Receipt Confirmed: Outstanding patient balance of Rs. 4,500 has been cleared via ${method}. Metropolis Diagnostics lab test is now marked as **PAID**.`
    });
  }
}

function openLabReportModal(labId) {
  if (!prevntivData.billingDashboard) return;
  const lab = prevntivData.billingDashboard.recentLabResults.find(l => l.id === labId);
  if (!lab) return;

  const contentEl = document.getElementById("lab-report-modal-content");
  if (contentEl) {
    contentEl.innerHTML = `
      <div class="p-5 space-y-4 text-xs">
        <div class="flex items-start justify-between pb-3 border-b border-slate-100">
          <div>
            <h4 class="text-base font-bold text-slate-900">${lab.name}</h4>
            <p class="text-xs text-slate-500">Collected on ${lab.date} · Metropolis Healthcare Diagnostic Labs</p>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-semibold ${lab.badgeClass}">${lab.status}</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200/60">
                <th class="py-2.5 px-3">Marker / Biomarker</th>
                <th class="py-2.5 px-3">Result</th>
                <th class="py-2.5 px-3">Reference Range</th>
                <th class="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${lab.details.map(d => `
                <tr class="hover:bg-slate-50/50">
                  <td class="py-2.5 px-3 font-semibold text-slate-900">${d.marker}</td>
                  <td class="py-2.5 px-3 font-bold text-slate-800">${d.value}</td>
                  <td class="py-2.5 px-3 text-slate-500">${d.range}</td>
                  <td class="py-2.5 px-3">
                    <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${d.status.includes('Normal') || d.status.includes('Optimal') || d.status.includes('Protective') ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${d.status}</span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
          <span class="text-slate-500 font-bold block mb-1">Clinical Interpretation</span>
          <p class="text-slate-600 leading-relaxed">${lab.notes}</p>
        </div>
      </div>
    `;
  }

  openModal("lab-report-modal");
}

function closeLabReportModal() {
  closeModal("lab-report-modal");
}

window.openPaymentModal = openPaymentModal;
window.closePaymentModal = closePaymentModal;
window.processPayment = processPayment;
window.openLabReportModal = openLabReportModal;
window.closeLabReportModal = closeLabReportModal;
window.initBillingScreen = initBillingScreen;

/**
 * =========================================================
 * 15. Activity Level Details Screen Interactivity
 * Matches exact UI & Features from media_1795329800146_60b144d4.png
 * =========================================================
 */
let activityReadingsExpanded = false;
let currentActivityChartType = "Line Chart";

function initActivityScreen() {
  // Timeframe buttons
  const tfBtns = document.querySelectorAll(".activity-timeframe-btn");
  tfBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const tf = e.currentTarget.getAttribute("data-tf");
      setActivityTimeframe(tf);
    });
  });

  // Date range dropdown
  const dateBtn = document.getElementById("activity-date-btn");
  const dateMenu = document.getElementById("activity-date-menu");
  if (dateBtn && dateMenu) {
    dateBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dateMenu.classList.toggle("hidden");
    });
    document.addEventListener("click", () => {
      dateMenu.classList.add("hidden");
    });
  }

  // Chart type dropdown
  const chartTypeBtn = document.getElementById("activity-chart-type-btn");
  const chartTypeMenu = document.getElementById("activity-chart-type-menu");
  if (chartTypeBtn && chartTypeMenu) {
    chartTypeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      chartTypeMenu.classList.toggle("hidden");
    });
    document.addEventListener("click", () => {
      chartTypeMenu.classList.add("hidden");
    });
  }

  // Initial renders
  renderActivityReadings();
  renderActivityDonut();
  renderActivityGoals();
}

function setActivityTimeframe(tf) {
  if (!prevntivData.activityDashboard || !prevntivData.activityDashboard.trends[tf]) return;

  prevntivData.activityDashboard.trends.activeTimeframe = tf;

  // Update capsule button styles
  document.querySelectorAll(".activity-timeframe-btn").forEach(btn => {
    if (btn.getAttribute("data-tf") === tf) {
      btn.className = "activity-timeframe-btn px-3 py-1 rounded-lg bg-white text-slate-900 shadow-2xs transition-all font-bold";
    } else {
      btn.className = "activity-timeframe-btn px-3 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition-all font-semibold";
    }
  });

  updateActivityChart(tf);
  showToast(`Switched Activity view to ${tf} timeframe`);
}

function setActivityChartType(type) {
  currentActivityChartType = type;
  const btn = document.getElementById("activity-chart-type-btn");
  if (btn) {
    btn.querySelector("span").textContent = type;
  }
  const menu = document.getElementById("activity-chart-type-menu");
  if (menu) menu.classList.add("hidden");

  updateActivityChart(prevntivData.activityDashboard.trends.activeTimeframe || "Daily");
  showToast(`Chart style changed to ${type}`);
}

function selectActivityDate(rangeStr) {
  const label = document.getElementById("activity-selected-date");
  if (label) label.textContent = rangeStr;
  const menu = document.getElementById("activity-date-menu");
  if (menu) menu.classList.add("hidden");
  showToast(`Activity timeframe set to: ${rangeStr}`);
}

function computeSmoothSpline(points, width = 650, height = 240, minY = 14, maxY = 210, maxVal = 700) {
  if (!points || points.length === 0) return { pathD: "", areaD: "", coords: [] };

  const total = points.length;
  const startX = 30;
  const endX = 620;
  const stepX = (endX - startX) / (total - 1);

  const coords = points.map((p, idx) => {
    const x = startX + idx * stepX;
    const y = maxY - (p.value / maxVal) * (maxY - minY);
    return { x, y, ...p };
  });

  if (coords.length === 1) {
    return { pathD: `M ${coords[0].x},${coords[0].y}`, areaD: "", coords };
  }

  let pathD = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;

  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 5.5;
    const cp1y = p1.y + (p2.y - p0.y) / 5.5;
    const cp2x = p2.x - (p3.x - p1.x) / 5.5;
    const cp2y = p2.y - (p3.y - p1.y) / 5.5;

    pathD += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }

  const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)},${maxY} L ${coords[0].x.toFixed(1)},${maxY} Z`;

  return { pathD, areaD, coords };
}

function updateActivityChart(tf) {
  const trendData = prevntivData.activityDashboard?.trends[tf];
  if (!trendData) return;

  const pathEl = document.getElementById("activity-curve-path");
  const areaEl = document.getElementById("activity-curve-area");
  const dotsGroup = document.getElementById("activity-dots-group");
  const xAxis = document.getElementById("activity-x-axis");

  const spline = computeSmoothSpline(trendData.points);

  if (pathEl) {
    if (currentActivityChartType === "Spline Area") {
      pathEl.setAttribute("stroke-width", "3");
    } else {
      pathEl.setAttribute("stroke-width", "2.5");
    }
    pathEl.setAttribute("d", spline.pathD);
  }

  if (areaEl) {
    areaEl.setAttribute("d", spline.areaD);
    if (currentActivityChartType === "Bar View") {
      areaEl.style.opacity = "0.15";
    } else {
      areaEl.style.opacity = "1";
    }
  }

  // Update X-Axis
  if (xAxis && trendData.labels) {
    xAxis.innerHTML = trendData.labels.map(l => `<span>${l}</span>`).join('');
  }

  // Update Dots
  if (dotsGroup && spline.coords) {
    dotsGroup.innerHTML = spline.coords.map(pt => {
      // In screenshot, specific key timestamps have visible circle markers
      const isVisible = pt.dot !== false;
      const r = isVisible ? "4.5" : "3.5";
      const opacity = isVisible ? "1" : "0.3";
      
      // Determine intensity category color
      let dotColor = "#029C6B";
      let tier = "Active (400-600 kcal)";
      if (pt.value < 200) {
        dotColor = "#EF4444";
        tier = "Low (<200 kcal)";
      } else if (pt.value <= 400) {
        dotColor = "#EAB308";
        tier = "Moderate (200-400 kcal)";
      } else if (pt.value > 600) {
        dotColor = "#0F766E";
        tier = "High (>600 kcal)";
      }

      return `
        <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}" fill="white" stroke="${dotColor}" stroke-width="2.5" opacity="${opacity}" class="activity-chart-dot cursor-pointer transition-transform hover:scale-150" data-point="${pt.time}: ${pt.value} kcal (${tier})"></circle>
      `;
    }).join('');

    setupActivityDotTooltips();
  }
}

function setupActivityDotTooltips() {
  document.querySelectorAll(".activity-chart-dot").forEach(dot => {
    dot.addEventListener("mouseenter", (e) => {
      const info = e.currentTarget.getAttribute("data-point");
      showToast(`Activity Telemetry: ${info}`, 1800);
    });
  });
}

function renderActivityReadings() {
  const tbody = document.getElementById("activity-readings-tbody");
  if (!tbody || !prevntivData.activityDashboard) return;

  const dataset = activityReadingsExpanded
    ? [...prevntivData.activityDashboard.recentReadings, ...prevntivData.activityDashboard.extendedReadings]
    : prevntivData.activityDashboard.recentReadings;

  tbody.innerHTML = dataset.map(r => `
    <tr class="hover:bg-slate-50/70 transition-colors">
      <td class="py-2.5 pr-2 font-medium text-slate-800">${r.time}</td>
      <td class="py-2.5 px-2 font-semibold text-slate-900">${r.calories}</td>
      <td class="py-2.5 pl-2">
        <div class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full ${r.intensityDot}"></span>
          <span class="font-medium text-slate-700">${r.intensity}</span>
        </div>
      </td>
    </tr>
  `).join('');
}

function toggleActivityReadings() {
  activityReadingsExpanded = !activityReadingsExpanded;
  renderActivityReadings();

  const btn = document.getElementById("activity-view-all-readings-btn");
  if (btn) {
    if (activityReadingsExpanded) {
      btn.innerHTML = `<span>Show Less</span> <span>↑</span>`;
      showToast("Expanded full continuous telemetry logs");
    } else {
      btn.innerHTML = `<span>View All Readings</span> <span>→</span>`;
    }
  }
}

function renderActivityDonut() {
  // Donut static presentation is embedded in SVG with exact segment mathematics
}

function renderActivityGoals() {
  if (!prevntivData.activityDashboard || !prevntivData.activityDashboard.goals) return;

  const g = prevntivData.activityDashboard.goals;
  const pct = Math.min(100, Math.round((g.currentCalories / g.targetCalories) * 100));

  const curEl = document.getElementById("act-goal-current");
  const targetEl = document.getElementById("act-goal-target-text");
  const pctCircle = document.getElementById("act-goal-percent-circle");
  const pctText = document.getElementById("act-goal-percent-text");
  const ring = document.getElementById("act-goal-ring");

  const stepsEl = document.getElementById("act-stat-steps");
  const distEl = document.getElementById("act-stat-distance");
  const timeEl = document.getElementById("act-stat-time");

  if (curEl) curEl.textContent = g.currentCalories;
  if (targetEl) targetEl.textContent = `/ ${g.targetCalories} kcal`;
  if (pctCircle) pctCircle.textContent = `${pct}%`;
  if (pctText) pctText.textContent = `${pct}%`;

  if (stepsEl) stepsEl.textContent = g.steps;
  if (distEl) distEl.textContent = g.distance;
  if (timeEl) timeEl.textContent = g.activeTime;

  // Ring circumference = 2 * PI * 16 = 100.53
  if (ring) {
    const dash = (pct / 100) * 100.53;
    ring.setAttribute("stroke-dasharray", `${dash.toFixed(1)} 100.5`);
  }
}

function openSetGoalModal() {
  if (prevntivData.activityDashboard && prevntivData.activityDashboard.goals) {
    const g = prevntivData.activityDashboard.goals;
    const calInput = document.getElementById("goal-input-calories");
    const stepsInput = document.getElementById("goal-input-steps");
    const timeInput = document.getElementById("goal-input-time");
    const distInput = document.getElementById("goal-input-distance");

    if (calInput) calInput.value = g.targetCalories;
    if (stepsInput) stepsInput.value = parseInt(g.steps.replace(/,/g, '')) || 7000;
    if (timeInput) timeInput.value = parseInt(g.activeTime) || 45;
    if (distInput) distInput.value = parseFloat(g.distance) || 5.0;
  }
  openModal("set-goal-modal");
}

function closeSetGoalModal() {
  closeModal("set-goal-modal");
}

function saveActivityGoal(event) {
  event.preventDefault();
  const calVal = parseInt(document.getElementById("goal-input-calories")?.value) || 500;
  const stepsVal = parseInt(document.getElementById("goal-input-steps")?.value) || 7000;
  const timeVal = parseInt(document.getElementById("goal-input-time")?.value) || 45;
  const distVal = parseFloat(document.getElementById("goal-input-distance")?.value) || 5.0;

  if (prevntivData.activityDashboard && prevntivData.activityDashboard.goals) {
    prevntivData.activityDashboard.goals.targetCalories = calVal;
    prevntivData.activityDashboard.goals.steps = stepsVal.toLocaleString();
    prevntivData.activityDashboard.goals.activeTime = `${timeVal} min`;
    prevntivData.activityDashboard.goals.distance = `${distVal.toFixed(1)} km`;
    prevntivData.activityDashboard.goals.percentage = Math.round((prevntivData.activityDashboard.goals.currentCalories / calVal) * 100);
  }

  renderActivityGoals();
  closeSetGoalModal();
  showToast(`Daily Goal updated to ${calVal} kcal & ${stepsVal.toLocaleString()} steps!`);

  if (prevntivSIInstance) {
    prevntivSIInstance.chatHistory.push({
      sender: "si",
      time: "Just now",
      text: `Goal Updated: Daily Caloric Target is now **${calVal} kcal** with **${stepsVal.toLocaleString()} steps**. Current progress is **${Math.round((482 / calVal) * 100)}%**.`
    });
  }
}

function exportActivityData() {
  if (!prevntivData.activityDashboard) return;

  const readings = [
    ...prevntivData.activityDashboard.recentReadings,
    ...prevntivData.activityDashboard.extendedReadings
  ];

  let csvContent = "Time,Calories (kcal),Intensity Tier,Status\n";
  readings.forEach(r => {
    csvContent += `"${r.time}",${r.calories},"${r.intensity}","Normal Track"\n`;
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Prevntiv_Activity_Report_12-18Aug2025.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast("Exported 7-Day Activity & Calorimetry CSV Report");
}

window.initActivityScreen = initActivityScreen;
window.setActivityTimeframe = setActivityTimeframe;
window.setActivityChartType = setActivityChartType;
window.selectActivityDate = selectActivityDate;
window.updateActivityChart = updateActivityChart;
window.renderActivityReadings = renderActivityReadings;
window.toggleActivityReadings = toggleActivityReadings;
window.renderActivityDonut = renderActivityDonut;
window.renderActivityGoals = renderActivityGoals;
window.openSetGoalModal = openSetGoalModal;
window.closeSetGoalModal = closeSetGoalModal;
window.saveActivityGoal = saveActivityGoal;
window.exportActivityData = exportActivityData;

/**
 * =========================================================
 * 16. Clinical Chat & Teleconsultation Screen Interactivity
 * Matches exact UI & Features from media_1795349060992_43b45467.png
 * =========================================================
 */
let consultationTimerInterval = null;
let consultationRemainingSeconds = 872; // 14:32

function initChatScreen() {
  renderChatDoctorsList();
  renderActiveChat();
  renderCarePlan();

  // Consultation live timer
  if (!consultationTimerInterval) {
    consultationTimerInterval = setInterval(() => {
      if (consultationRemainingSeconds > 0) {
        consultationRemainingSeconds--;
        const m = Math.floor(consultationRemainingSeconds / 60);
        const s = consultationRemainingSeconds % 60;
        const timeStr = `${m}:${s < 10 ? '0' : ''}${s}`;
        
        const timerEl = document.getElementById("chat-active-consultation-timer");
        if (timerEl) {
          timerEl.textContent = `Consultation active — ends in ${timeStr}`;
        }
        const modalTimer = document.getElementById("video-modal-timer");
        if (modalTimer) {
          modalTimer.textContent = `${timeStr} remaining`;
        }
      }
    }, 1000);
  }

  // Close options menu on outside click
  document.addEventListener("click", (e) => {
    const menu = document.getElementById("chat-options-menu");
    const btn = document.getElementById("chat-options-btn");
    if (menu && !menu.contains(e.target) && btn && !btn.contains(e.target)) {
      menu.classList.add("hidden");
    }
  });
}

function renderChatDoctorsList(filteredList = null) {
  const container = document.getElementById("chat-conversations-list");
  if (!container || !prevntivData.chatDashboard) return;

  const docs = filteredList || prevntivData.chatDashboard.doctors;
  const activeId = prevntivData.chatDashboard.activeDoctorId;

  container.innerHTML = docs.map(doc => {
    const isActive = doc.id === activeId;
    const activeClass = isActive ? "bg-[#F4FAF6] border-l-4 border-[#029C6B]" : "hover:bg-slate-50 border-l-4 border-transparent";
    const timeColor = doc.unread ? "text-[#029C6B] font-semibold" : "text-slate-400";
    const msgColor = doc.unread ? "font-bold text-slate-800" : "text-slate-500";

    let avatarMarkup = '';
    if (doc.avatar) {
      avatarMarkup = `<img src="${doc.avatar}" alt="${doc.name}" class="w-full h-full object-cover" onerror="this.onerror=null; this.parentNode.innerHTML='<span class=\\'font-bold text-slate-700 text-xs\\'>${doc.initials}</span>'">`;
    } else {
      avatarMarkup = `<div class="w-full h-full bg-[#A7F3D0] text-[#065F46] font-bold text-xs flex items-center justify-center">${doc.initials}</div>`;
    }

    return `
      <div onclick="selectChatDoctor('${doc.id}')" class="p-4 cursor-pointer transition-all ${activeClass}">
        <div class="flex items-start gap-3">
          <div class="relative flex-shrink-0">
            <div class="w-10 h-10 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center border border-slate-200/60 shadow-2xs">
              ${avatarMarkup}
            </div>
            ${doc.status === 'Online' ? '<span class="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#029C6B] ring-2 ring-white"></span>' : ''}
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between mb-0.5">
              <h3 class="text-xs font-bold text-slate-900 truncate">${doc.name}</h3>
              <span class="text-[11px] ${timeColor} flex-shrink-0 ml-1">${doc.time}</span>
            </div>
            <p class="text-[11px] text-slate-400 truncate mb-1">${doc.specialty} • ${doc.subSpecialty}</p>
            <div class="flex items-center justify-between">
              <p class="text-xs ${msgColor} truncate">${escapeHtml(doc.lastMessage)}</p>
              ${doc.unread ? '<span class="w-2 h-2 rounded-full bg-[#029C6B] flex-shrink-0 ml-2"></span>' : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function selectChatDoctor(doctorId) {
  if (!prevntivData.chatDashboard) return;
  prevntivData.chatDashboard.activeDoctorId = doctorId;

  const doc = prevntivData.chatDashboard.doctors.find(d => d.id === doctorId);
  if (doc) {
    doc.unread = false;
    doc.unreadCount = 0;
  }

  const unreadCount = prevntivData.chatDashboard.doctors.filter(d => d.unread).length;
  const badgeEl = document.getElementById("chat-unread-badge");
  if (badgeEl) {
    badgeEl.textContent = unreadCount;
    if (unreadCount === 0) badgeEl.classList.add("hidden");
    else badgeEl.classList.remove("hidden");
  }

  renderChatDoctorsList();
  renderActiveChat();
  renderCarePlan();

  if (doc) showToast(`Switched consultation to ${doc.name}`);
}

function filterChatDoctors(query) {
  if (!prevntivData.chatDashboard) return;
  const q = (query || "").toLowerCase().trim();
  if (!q) {
    renderChatDoctorsList();
    return;
  }

  const filtered = prevntivData.chatDashboard.doctors.filter(doc => 
    doc.name.toLowerCase().includes(q) ||
    doc.specialty.toLowerCase().includes(q) ||
    doc.subSpecialty.toLowerCase().includes(q)
  );

  renderChatDoctorsList(filtered);
}

function renderActiveChat() {
  if (!prevntivData.chatDashboard) return;
  const doc = prevntivData.chatDashboard.doctors.find(d => d.id === prevntivData.chatDashboard.activeDoctorId) || prevntivData.chatDashboard.doctors[0];
  if (!doc) return;

  const avatarContainer = document.getElementById("chat-active-avatar");
  const nameEl = document.getElementById("chat-active-name");
  const specEl = document.getElementById("chat-active-specialty-badge");
  const onlineDot = document.getElementById("chat-active-online-dot");
  const statusDot = document.getElementById("chat-status-indicator-dot");
  const statusText = document.getElementById("chat-active-status-text");
  const consultBar = document.getElementById("chat-active-consultation-bar");

  if (avatarContainer) {
    if (doc.avatar) {
      avatarContainer.innerHTML = `<img src="${doc.avatar}" alt="${doc.name}" class="w-full h-full object-cover" onerror="this.onerror=null; this.parentNode.innerHTML='<span class=\\'font-bold text-slate-700 text-xs\\'>${doc.initials}</span>'">`;
    } else {
      avatarContainer.innerHTML = `<div class="w-full h-full bg-[#A7F3D0] text-[#065F46] font-bold text-xs flex items-center justify-center">${doc.initials}</div>`;
    }
  }

  if (nameEl) nameEl.textContent = doc.name;
  if (specEl) specEl.textContent = doc.specialty;

  if (doc.status === "Online") {
    onlineDot?.classList.remove("hidden");
    if (statusDot) statusDot.className = "w-1.5 h-1.5 rounded-full bg-[#029C6B]";
    if (statusText) statusText.textContent = "Online";
  } else {
    onlineDot?.classList.add("hidden");
    if (statusDot) statusDot.className = "w-1.5 h-1.5 rounded-full bg-slate-300";
    if (statusText) statusText.textContent = "Offline";
  }

  if (consultBar) {
    if (doc.activeConsultation) {
      consultBar.classList.remove("hidden");
    } else {
      consultBar.classList.add("hidden");
    }
  }

  renderActiveMessages(doc);
}

/** Escape user-entered text before it is placed in HTML. */
function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderActiveMessages(doc = null) {
  const container = document.getElementById("chat-messages-container");
  if (!container || !prevntivData.chatDashboard) return;

  const currentDoc = doc || prevntivData.chatDashboard.doctors.find(d => d.id === prevntivData.chatDashboard.activeDoctorId);
  if (!currentDoc) return;

  const msgs = currentDoc.messages || [];

  let html = `
    <!-- Date Chip -->
    <div class="flex items-center justify-center my-3">
      <span class="px-3.5 py-1 rounded-full bg-[#F1F5F9] text-slate-400 text-[10.5px] font-bold tracking-wider uppercase">
        TODAY
      </span>
    </div>
  `;

  msgs.forEach(m => {
    if (m.sender === "doctor") {
      html += `
        <div class="flex flex-col items-start max-w-[85%] sm:max-w-[75%] space-y-1">
          <span class="text-[10px] font-bold text-slate-400 tracking-wider uppercase ml-10">${m.senderName}</span>
          <div class="flex items-start gap-2.5">
            <div class="w-7 h-7 rounded-full bg-[#A7F3D0] text-[#065F46] text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
              ${currentDoc.initials}
            </div>
            <div class="bg-white rounded-2xl rounded-tl-sm p-4 text-xs text-slate-700 shadow-2xs border border-slate-100 leading-relaxed">
              ${escapeHtml(m.text)}
            </div>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="flex flex-col items-end max-w-[85%] sm:max-w-[75%] ml-auto space-y-1">
          <div class="flex items-start gap-2.5 justify-end">
            <div class="bg-[#029C6B] text-white rounded-2xl rounded-tr-sm p-3.5 sm:p-4 text-xs leading-relaxed shadow-2xs">
              ${escapeHtml(m.text)}
            </div>
            <div class="w-7 h-7 rounded-full overflow-hidden bg-emerald-100 border border-emerald-200 flex-shrink-0 mt-0.5 shadow-2xs">
              <img src="assets/priya_avatar_exact.png" alt="Priya Sharma" class="w-full h-full object-cover" onerror="this.onerror=null; this.parentNode.innerHTML='<span class=\\'font-bold text-[#029C6B] text-[10px]\\'>PS</span>'">
            </div>
          </div>
          <div class="flex items-center gap-1 text-[10.5px] text-slate-400 pr-9">
            <span>${m.time || 'Just now'}</span>
            <svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7m-5 0l4 4L22 7"/>
            </svg>
          </div>
        </div>
      `;
    }
  });

  container.innerHTML = html;
  container.scrollTop = container.scrollHeight;
}

function sendChatMessage(event) {
  event.preventDefault();
  const input = document.getElementById("chat-text-input");
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  if (!prevntivData.chatDashboard) return;
  const currentDoc = prevntivData.chatDashboard.doctors.find(d => d.id === prevntivData.chatDashboard.activeDoctorId);
  if (!currentDoc) return;

  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedTime = `${hours % 12 || 12}:${minutes < 10 ? '0' : ''}${minutes} ${ampm}`;

  currentDoc.messages.push({
    id: `m-user-${Date.now()}`,
    sender: "patient",
    senderName: "Priya Sharma",
    text: text,
    time: formattedTime,
    status: "delivered"
  });

  currentDoc.lastMessage = text;
  input.value = "";

  renderActiveMessages(currentDoc);
  renderChatDoctorsList();

  setTimeout(() => {
    simulateDoctorReply(text, currentDoc);
  }, 1200);
}

function simulateDoctorReply(userText, doc) {
  const q = userText.toLowerCase();
  let replyText = "";

  if (q.includes("blood work") || q.includes("cbc") || q.includes("thyroid") || q.includes("test") || q.includes("lab")) {
    replyText = `The standard CBC and Thyroid panel requisitions have been sent to your portal. You can present the digital barcode at Metropolis or download the PDF under Quick Actions.`;
  } else if (q.includes("side effect") || q.includes("fatigue") || q.includes("tired") || q.includes("dizzy")) {
    replyText = `Understood. Mild initial fatigue can happen as your body adjusts to Rosuvastatin and Metformin. Make sure to take your statin strictly at bedtime with adequate hydration.`;
  } else if (q.includes("prescription") || q.includes("medication") || q.includes("dosage") || q.includes("refill")) {
    replyText = `Your active prescription (Rosuvastatin 10mg & Metformin 500mg) remains valid through February 2025. You can view the complete digital Rx under 'View Prescription'.`;
  } else if (q.includes("appointment") || q.includes("schedule") || q.includes("follow up") || q.includes("nov 15")) {
    replyText = `Yes, our next follow-up appointment is confirmed for Nov 15, 2024 at 10:00 AM. We will review your new lab panels then.`;
  } else {
    replyText = `Thank you for the update, Priya. I have appended this note to your ongoing clinical chart. Let me know if any new symptoms arise before our next check-up!`;
  }

  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedTime = `${hours % 12 || 12}:${minutes < 10 ? '0' : ''}${minutes} ${ampm}`;

  doc.messages.push({
    id: `m-doc-${Date.now()}`,
    sender: "doctor",
    senderName: doc.name.toUpperCase(),
    text: replyText,
    time: formattedTime,
    status: "delivered"
  });

  doc.lastMessage = replyText;
  renderActiveMessages(doc);
  renderChatDoctorsList();
  showToast(`New reply from ${doc.name}`);

  if (prevntivSIInstance) {
    prevntivSIInstance.chatHistory.push({
      sender: "si",
      time: "Just now",
      text: `Clinical Teleconsultation: **${doc.name}** responded regarding your inquiry. Requisitions and care plan details are updated.`
    });
  }
}

function renderCarePlan() {
  if (!prevntivData.chatDashboard) return;
  const doc = prevntivData.chatDashboard.doctors.find(d => d.id === prevntivData.chatDashboard.activeDoctorId) || prevntivData.chatDashboard.doctors[0];
  if (!doc || !doc.carePlan) return;

  const cp = doc.carePlan;

  const nextDateEl = document.getElementById("care-plan-next-date");
  const nextDetailsEl = document.getElementById("care-plan-next-details");
  const medsList = document.getElementById("care-plan-meds-list");
  const tipEl = document.getElementById("care-plan-health-tip");

  if (nextDateEl) nextDateEl.textContent = cp.nextAppointment.date;
  if (nextDetailsEl) nextDetailsEl.textContent = `${cp.nextAppointment.time} • ${cp.nextAppointment.title}`;

  if (medsList && cp.medications) {
    medsList.innerHTML = cp.medications.map(m => `
      <div class="flex items-center justify-between pb-2 border-b border-slate-100 last:border-0 last:pb-0">
        <div>
          <span class="text-xs font-bold text-slate-800 block">${m.name}</span>
          <span class="text-[10.5px] text-slate-400 font-medium">${m.dosage}</span>
        </div>
        <span class="w-5 h-5 rounded-full bg-emerald-50 text-[#029C6B] flex items-center justify-center flex-shrink-0" title="Active Compliant">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>
        </span>
      </div>
    `).join('');
  }

  if (tipEl) tipEl.textContent = cp.healthTip;
}

function startVideoCall() {
  if (!prevntivData.chatDashboard) return;
  const doc = prevntivData.chatDashboard.doctors.find(d => d.id === prevntivData.chatDashboard.activeDoctorId) || prevntivData.chatDashboard.doctors[0];
  
  const nameEl = document.getElementById("video-modal-doctor-name");
  const avatarEl = document.getElementById("video-modal-avatar");
  const statusEl = document.getElementById("video-modal-status-text");

  if (nameEl) nameEl.textContent = doc.name;
  if (avatarEl) avatarEl.textContent = doc.initials;
  if (statusEl) statusEl.textContent = `Connected with ${doc.name}`;

  openModal("video-call-modal");
  showToast(`Initiated encrypted HD video consultation with ${doc.name}`);
}

function closeVideoCallModal() {
  closeModal("video-call-modal");
  showToast("Video consultation concluded.");
}

function viewActivePrescriptionModal() {
  openModal("prescription-view-modal");
  const menu = document.getElementById("chat-options-menu");
  if (menu) menu.classList.add("hidden");
}

function closePrescriptionModal() {
  closeModal("prescription-view-modal");
}

function openMedicalRequisitionModal() {
  openLabReportModal('lab-1');
}

function toggleChatOptionsMenu() {
  const menu = document.getElementById("chat-options-menu");
  if (menu) menu.classList.toggle("hidden");
}

function exportChatTranscript() {
  if (!prevntivData.chatDashboard) return;
  const doc = prevntivData.chatDashboard.doctors.find(d => d.id === prevntivData.chatDashboard.activeDoctorId);
  if (!doc) return;

  let transcript = `PREVNTIV CLINICAL TELECONSULTATION TRANSCRIPT\n`;
  transcript += `==============================================\n`;
  transcript += `Physician: ${doc.name} (${doc.specialty})\n`;
  transcript += `Patient: Priya Sharma (ID: PRV-882-901)\n`;
  transcript += `Date: 15 November 2024\n`;
  transcript += `Status: Verified & Encrypted Session\n\n`;

  doc.messages.forEach(m => {
    transcript += `[${m.time || '10:40 AM'}] ${m.senderName}: ${m.text}\n\n`;
  });

  transcript += `Active Medications: Rosuvastatin 10mg Daily, Metformin 500mg Twice Daily\n`;
  transcript += `Next Review: Nov 15, 2024 at 10:00 AM\n`;

  const blob = new Blob([transcript], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Consultation_Transcript_${doc.name.replace(/\s+/g, '_')}.txt`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  const menu = document.getElementById("chat-options-menu");
  if (menu) menu.classList.add("hidden");

  showToast(`Exported clinical transcript for ${doc.name}`);
}

function triggerChatAttachment() {
  showToast("Medical file attach: Select lab report, photo, or ECG snippet (PDF/PNG)");
}

function toggleVoiceInput() {
  showToast("Audio Telemetry: Recording encrypted clinical voice note...");
  setTimeout(() => {
    showToast("Voice note transcribed: 'Checking if fatigue is related to statin dosage'");
    const input = document.getElementById("chat-text-input");
    if (input) input.value = "Checking if fatigue is related to statin dosage";
  }, 1500);
}

window.initChatScreen = initChatScreen;
window.renderChatDoctorsList = renderChatDoctorsList;
window.selectChatDoctor = selectChatDoctor;
window.filterChatDoctors = filterChatDoctors;
window.renderActiveChat = renderActiveChat;
window.renderActiveMessages = renderActiveMessages;
window.sendChatMessage = sendChatMessage;
window.renderCarePlan = renderCarePlan;
window.startVideoCall = startVideoCall;
window.closeVideoCallModal = closeVideoCallModal;
window.viewActivePrescriptionModal = viewActivePrescriptionModal;
window.closePrescriptionModal = closePrescriptionModal;
window.openMedicalRequisitionModal = openMedicalRequisitionModal;
window.toggleChatOptionsMenu = toggleChatOptionsMenu;
window.exportChatTranscript = exportChatTranscript;
window.triggerChatAttachment = triggerChatAttachment;
window.toggleVoiceInput = toggleVoiceInput;

/**
 * ====================================================================
 * 16. RECORDS & MEDICAL DOCUMENTS INTERACTIVE MODULE
 * Matching My Documents Screen UI & Features (media_1795351542268_edeb7b19.png)
 * User instruction: "instead of 3 add a delete button"
 * ====================================================================
 */

function initRecordsScreen() {
  // 1. Search input
  const searchInput = document.getElementById("records-search-input");
  searchInput?.addEventListener("input", (e) => {
    if (!prevntivData.recordsDashboard) return;
    prevntivData.recordsDashboard.searchQuery = e.target.value.trim().toLowerCase();
    prevntivData.recordsDashboard.currentPage = 1;
    renderRecordsList();
  });

  // 2. Filter chips
  const filterChips = document.querySelectorAll(".records-filter-chip");
  filterChips.forEach(chip => {
    chip.addEventListener("click", (e) => {
      if (!prevntivData.recordsDashboard) return;
      const cat = e.currentTarget.getAttribute("data-category");
      prevntivData.recordsDashboard.activeFilter = cat;
      prevntivData.recordsDashboard.currentPage = 1;
      
      // Update chip styles
      filterChips.forEach(c => {
        if (c.getAttribute("data-category") === cat) {
          c.className = "records-filter-chip rounded-full px-4 py-1.5 bg-[#029C6B] text-white font-semibold text-xs transition-all shadow-sm flex-shrink-0";
        } else {
          c.className = "records-filter-chip rounded-full px-4 py-1.5 bg-white border border-slate-200 text-slate-600 hover:text-slate-900 font-medium text-xs transition-all flex-shrink-0";
        }
      });

      renderRecordsList();
    });
  });

  // 3. Select mode toggle
  const selectModeBtn = document.getElementById("records-select-mode-btn");
  selectModeBtn?.addEventListener("click", () => {
    if (!prevntivData.recordsDashboard) return;
    prevntivData.recordsDashboard.selectMode = !prevntivData.recordsDashboard.selectMode;
    if (!prevntivData.recordsDashboard.selectMode) {
      prevntivData.recordsDashboard.selectedDocIds = [];
    }
    const toolbar = document.getElementById("records-bulk-toolbar");
    if (toolbar) {
      if (prevntivData.recordsDashboard.selectMode) {
        toolbar.classList.remove("hidden");
        selectModeBtn.textContent = "Cancel Selection";
        selectModeBtn.className = "text-xs font-bold text-rose-600 hover:text-rose-700 px-3.5 py-2 rounded-xl hover:bg-rose-50 transition-colors";
      } else {
        toolbar.classList.add("hidden");
        selectModeBtn.textContent = "Select";
        selectModeBtn.className = "text-xs font-bold text-slate-700 hover:text-[#029C6B] px-3.5 py-2 rounded-xl hover:bg-slate-100 transition-colors";
      }
    }
    renderRecordsList();
  });

  // 4. View mode switcher (List vs Grid)
  document.getElementById("records-view-list-btn")?.addEventListener("click", () => {
    if (!prevntivData.recordsDashboard) return;
    prevntivData.recordsDashboard.viewMode = "list";
    const listBtn = document.getElementById("records-view-list-btn");
    const gridBtn = document.getElementById("records-view-grid-btn");
    if (listBtn) listBtn.className = "p-1.5 rounded-lg border border-slate-200 text-[#029C6B] bg-[#EDFAF5] transition-all";
    if (gridBtn) gridBtn.className = "p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-600 transition-all";
    renderRecordsList();
  });

  document.getElementById("records-view-grid-btn")?.addEventListener("click", () => {
    if (!prevntivData.recordsDashboard) return;
    prevntivData.recordsDashboard.viewMode = "grid";
    const listBtn = document.getElementById("records-view-list-btn");
    const gridBtn = document.getElementById("records-view-grid-btn");
    if (gridBtn) gridBtn.className = "p-1.5 rounded-lg border border-slate-200 text-[#029C6B] bg-[#EDFAF5] transition-all";
    if (listBtn) listBtn.className = "p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-600 transition-all";
    renderRecordsList();
  });

  // 5. Rows per page selector
  const rppButtons = document.querySelectorAll(".records-rpp-btn");
  rppButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      if (!prevntivData.recordsDashboard) return;
      const rpp = parseInt(e.currentTarget.getAttribute("data-rpp"));
      prevntivData.recordsDashboard.rowsPerPage = rpp;
      prevntivData.recordsDashboard.currentPage = 1;
      
      rppButtons.forEach(b => {
        if (parseInt(b.getAttribute("data-rpp")) === rpp) {
          b.className = "records-rpp-btn px-2.5 py-0.5 rounded-full bg-[#EDFAF5] text-[#029C6B] font-bold text-xs border border-emerald-200 transition-colors";
        } else {
          b.className = "records-rpp-btn px-2.5 py-0.5 rounded-full text-slate-500 hover:text-slate-800 font-medium text-xs transition-colors";
        }
      });

      renderRecordsList();
    });
  });

  // 6. Pagination Prev/Next
  document.getElementById("records-prev-page-btn")?.addEventListener("click", () => {
    if (!prevntivData.recordsDashboard) return;
    if (prevntivData.recordsDashboard.currentPage > 1) {
      prevntivData.recordsDashboard.currentPage--;
      renderRecordsList();
    }
  });

  document.getElementById("records-next-page-btn")?.addEventListener("click", () => {
    if (!prevntivData.recordsDashboard) return;
    const filtered = getFilteredRecords();
    const totalPages = Math.ceil(filtered.length / prevntivData.recordsDashboard.rowsPerPage) || 1;
    if (prevntivData.recordsDashboard.currentPage < totalPages) {
      prevntivData.recordsDashboard.currentPage++;
      renderRecordsList();
    }
  });
}

function getFilteredRecords() {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return [];
  return rd.documents.filter(doc => {
    const matchesFilter = rd.activeFilter === "All" || doc.category === rd.activeFilter;
    const matchesSearch = !rd.searchQuery || 
      doc.title.toLowerCase().includes(rd.searchQuery) ||
      doc.category.toLowerCase().includes(rd.searchQuery) ||
      doc.issuer.toLowerCase().includes(rd.searchQuery) ||
      (doc.summary && doc.summary.toLowerCase().includes(rd.searchQuery));
    return matchesFilter && matchesSearch;
  });
}

function renderRecordsList() {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const container = document.getElementById("records-list-container");
  const filtered = getFilteredRecords();
  const totalDocs = rd.documents.length;
  const sharedDocs = rd.documents.filter(d => !d.isPrivate).length;
  const privateDocs = rd.documents.filter(d => d.isPrivate).length;

  // Update top storage & meta
  const metaTotalEl = document.getElementById("records-meta-total");
  const metaSharedEl = document.getElementById("records-meta-shared");
  const metaPrivateEl = document.getElementById("records-meta-private");
  const storagePillTextEl = document.getElementById("records-storage-text");
  const storagePercentBadgeEl = document.getElementById("records-storage-percent-badge");
  const storageProgressBarEl = document.getElementById("records-storage-progress-bar");

  if (metaTotalEl) metaTotalEl.textContent = `${totalDocs} Total Documents`;
  if (metaSharedEl) metaSharedEl.textContent = `• 🟢 ${sharedDocs} Shared with Doctors`;
  if (metaPrivateEl) metaPrivateEl.textContent = `• 🔒 ${privateDocs} Private`;
  
  if (storagePillTextEl) storagePillTextEl.textContent = `${rd.storage.usedMB} MB / ${rd.storage.totalMB} MB`;
  if (storagePercentBadgeEl) storagePercentBadgeEl.textContent = rd.storage.percentageText;
  if (storageProgressBarEl) storageProgressBarEl.style.width = `${Math.min(100, Math.max(4, rd.storage.percentage))}%`;

  // Update main dashboard vital card counter if present
  const valRecords = document.getElementById("val-records");
  if (valRecords) valRecords.textContent = totalDocs;

  // Pagination calculation
  const totalPages = Math.ceil(filtered.length / rd.rowsPerPage) || 1;
  if (rd.currentPage > totalPages) rd.currentPage = totalPages;
  const startIdx = (rd.currentPage - 1) * rd.rowsPerPage;
  const endIdx = Math.min(startIdx + rd.rowsPerPage, filtered.length);
  const pagedDocs = filtered.slice(startIdx, endIdx);

  // Update pagination summary
  const pageRangeEl = document.getElementById("records-showing-range");
  if (pageRangeEl) {
    if (filtered.length === 0) {
      pageRangeEl.textContent = "Showing 0 of 0 documents";
    } else {
      pageRangeEl.textContent = `Showing ${startIdx + 1}-${endIdx} of ${filtered.length} documents`;
    }
  }

  // Update pagination buttons
  const pageNumbersContainer = document.getElementById("records-page-numbers-container");
  if (pageNumbersContainer) {
    let pagesHtml = "";
    for (let p = 1; p <= totalPages; p++) {
      if (p === rd.currentPage) {
        pagesHtml += `<button type="button" class="w-7 h-7 rounded-full bg-[#029C6B] text-white font-bold text-xs flex items-center justify-center shadow-sm">${p}</button>`;
      } else {
        pagesHtml += `<button type="button" onclick="goToRecordsPage(${p})" class="w-7 h-7 rounded-full text-slate-600 hover:bg-slate-100 font-medium text-xs flex items-center justify-center transition-colors">${p}</button>`;
      }
    }
    pageNumbersContainer.innerHTML = pagesHtml;
  }

  const prevBtn = document.getElementById("records-prev-page-btn");
  const nextBtn = document.getElementById("records-next-page-btn");
  if (prevBtn) prevBtn.disabled = rd.currentPage <= 1;
  if (nextBtn) nextBtn.disabled = rd.currentPage >= totalPages;

  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="py-16 text-center text-slate-400">
        <svg class="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
        </svg>
        <p class="text-sm font-semibold text-slate-700">No medical records match your criteria.</p>
        <p class="text-xs text-slate-400 mt-1">Try clearing search filters or upload a new record.</p>
      </div>
    `;
    return;
  }

  // Render view mode
  if (rd.viewMode === "grid") {
    container.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4";
    container.innerHTML = pagedDocs.map(doc => renderRecordGridCard(doc)).join("");
  } else {
    container.className = "divide-y divide-slate-100";
    container.innerHTML = pagedDocs.map(doc => renderRecordRow(doc)).join("");
  }
}

function renderRecordRow(doc) {
  const isSelected = prevntivData.recordsDashboard.selectedDocIds.includes(doc.id);
  const selectMode = prevntivData.recordsDashboard.selectMode;

  // File icon badge
  let fileBadgeHtml = "";
  if (doc.type === "jpeg" || doc.type === "jpg" || doc.type === "png") {
    fileBadgeHtml = `
      <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#DCFCE7] flex flex-col items-center justify-center flex-shrink-0 text-emerald-700 shadow-2xs">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
        </svg>
        <span class="text-[9px] font-extrabold uppercase mt-0.5">JPEG</span>
      </div>
    `;
  } else {
    fileBadgeHtml = `
      <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#FEE2E2] flex flex-col items-center justify-center flex-shrink-0 text-rose-600 shadow-2xs">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
        </svg>
        <span class="text-[9px] font-extrabold uppercase mt-0.5">PDF</span>
      </div>
    `;
  }

  // Issuer icon
  let issuerIconSvg = "";
  if (doc.issuerIcon === "stethoscope" || doc.issuerIcon === "heart") {
    issuerIconSvg = `<svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>`;
  } else if (doc.issuerIcon === "lab") {
    issuerIconSvg = `<svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>`;
  } else if (doc.issuerIcon === "shield") {
    issuerIconSvg = `<svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`;
  } else if (doc.issuerIcon === "certificate") {
    issuerIconSvg = `<svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"/></svg>`;
  } else {
    issuerIconSvg = `<svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>`;
  }

  // Access status badge
  let accessPillHtml = "";
  if (doc.isPrivate) {
    accessPillHtml = `
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-medium border border-slate-200/60">
        <svg class="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
        </svg>
        <span>Private (Only you)</span>
      </span>
    `;
  } else {
    accessPillHtml = `
      <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDFAF5] text-[#029C6B] text-xs font-semibold border border-emerald-200/80">
        <span class="w-1.5 h-1.5 rounded-full bg-[#029C6B]"></span>
        <svg class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
        </svg>
        <span>${doc.accessStatus}</span>
      </span>
    `;
  }

  // Row status badge
  let statusBadgeHtml = "";
  if (doc.badge) {
    statusBadgeHtml = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${doc.badgeClass === 'pill-badge-slate' ? 'bg-slate-100 text-slate-700' : (doc.badgeClass === 'pill-badge-amber' ? 'bg-amber-100 text-amber-800' : 'bg-[#EDFAF5] text-[#029C6B]')}">✓ ${doc.badge}</span>`;
  }

  return `
    <div class="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors group" data-doc-id="${doc.id}">
      <div class="flex items-start gap-3.5 flex-1 min-w-0">
        ${selectMode ? `
          <input type="checkbox" ${isSelected ? 'checked' : ''} onchange="toggleSelectRecord('${doc.id}')" class="mt-3.5 w-4 h-4 rounded text-[#029C6B] focus:ring-[#029C6B] border-slate-300">
        ` : ''}

        ${fileBadgeHtml}

        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-2 mb-1">
            <h4 onclick="previewRecord('${doc.id}')" class="text-sm font-bold text-[#0F172A] hover:text-[#029C6B] cursor-pointer truncate transition-colors" title="Click to preview ${doc.title}">
              ${doc.title}
            </h4>
            <span class="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10.5px] font-medium">
              ${doc.category}
            </span>
            ${statusBadgeHtml}
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
            <span>${doc.size}</span>
            <span>•</span>
            <span>Uploaded ${doc.uploadDate}</span>
            <span>•</span>
          </div>

          <div class="flex items-center gap-1.5 text-xs text-[#029C6B] font-medium">
            ${issuerIconSvg}
            <span>${doc.issuer}</span>
          </div>
        </div>
      </div>

      <!-- Right Access Badge & Action Buttons -->
      <div class="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
        ${accessPillHtml}

        <div class="flex items-center gap-1">
          <!-- 1. View Eye Button -->
          <button type="button" onclick="previewRecord('${doc.id}')" class="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors" title="View Document">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
          </button>

          <!-- 2. Download Tray Button -->
          <button type="button" onclick="downloadRecord('${doc.id}')" class="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors" title="Download Document">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
          </button>

          <!-- 3. USER EXPLICIT REQUIREMENT: "instead of 3 add a delete button" -->
          <button type="button" onclick="deleteRecord('${doc.id}')" class="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors" title="Delete Document">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderRecordGridCard(doc) {
  const isSelected = prevntivData.recordsDashboard.selectedDocIds.includes(doc.id);
  const selectMode = prevntivData.recordsDashboard.selectMode;

  return `
    <div class="p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-[#029C6B]/50 hover:shadow-md transition-all flex flex-col justify-between" data-doc-id="${doc.id}">
      <div>
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-2">
            ${selectMode ? `
              <input type="checkbox" ${isSelected ? 'checked' : ''} onchange="toggleSelectRecord('${doc.id}')" class="w-4 h-4 rounded text-[#029C6B] focus:ring-[#029C6B] border-slate-300">
            ` : ''}
            <span class="w-8 h-8 rounded-xl ${doc.type === 'jpeg' ? 'bg-[#DCFCE7] text-emerald-700' : 'bg-[#FEE2E2] text-rose-600'} flex items-center justify-center font-bold text-[10px]">
              ${doc.type.toUpperCase()}
            </span>
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10.5px] font-medium">
            ${doc.category}
          </span>
        </div>

        <h4 onclick="previewRecord('${doc.id}')" class="text-sm font-bold text-slate-900 hover:text-[#029C6B] cursor-pointer line-clamp-1 mb-1">
          ${doc.title}
        </h4>
        <p class="text-[11.5px] text-slate-400 mb-3">${doc.size} • Uploaded ${doc.uploadDate}</p>
        <p class="text-xs text-[#029C6B] font-medium truncate mb-4">${doc.issuer}</p>
      </div>

      <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <span class="text-[11px] ${doc.isPrivate ? 'text-slate-400' : 'text-[#029C6B] font-semibold'} truncate max-w-[140px]">
          ${doc.isPrivate ? '🔒 Private' : '🟢 Shared with Doctors'}
        </span>
        <div class="flex items-center gap-1">
          <button type="button" onclick="previewRecord('${doc.id}')" class="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors" title="View">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
          </button>
          <button type="button" onclick="downloadRecord('${doc.id}')" class="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors" title="Download">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          </button>
          <button type="button" onclick="deleteRecord('${doc.id}')" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors" title="Delete">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </div>
    </div>
  `;
}

function deleteRecord(docId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const docIdx = rd.documents.findIndex(d => d.id === docId);
  if (docIdx === -1) return;

  const deletedDoc = rd.documents.splice(docIdx, 1)[0];
  deletedDoc.deletedDate = "Just now";
  rd.recentlyDeleted.unshift(deletedDoc);

  // Recalculate storage
  const docSizeMB = parseFloat(deletedDoc.size.replace(/[^0-9.]/g, '')) * (deletedDoc.size.includes('KB') ? 0.001 : 1);
  rd.storage.usedMB = Math.max(0.1, (parseFloat(rd.storage.usedMB) - docSizeMB).toFixed(1));
  rd.storage.percentage = Math.max(1, Math.round((rd.storage.usedMB / rd.storage.totalMB) * 100));
  rd.storage.percentageText = `${rd.storage.percentage}%`;

  // Update vitals
  if (prevntivData.vitals.records) {
    prevntivData.vitals.records.value = `${rd.documents.length}`;
  }

  closePreviewModal();
  renderRecordsList();

  showToast(`"${deletedDoc.title}" deleted. Moved to Recently Deleted.`);

  // Update AI layer if active
  if (prevntivSIInstance) {
    prevntivSIInstance.renderOnScreenSummary(true);
  }
}

function restoreRecord(docId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const docIdx = rd.recentlyDeleted.findIndex(d => d.id === docId);
  if (docIdx === -1) return;

  const restoredDoc = rd.recentlyDeleted.splice(docIdx, 1)[0];
  rd.documents.push(restoredDoc);

  // Recalculate storage
  const docSizeMB = parseFloat(restoredDoc.size.replace(/[^0-9.]/g, '')) * (restoredDoc.size.includes('KB') ? 0.001 : 1);
  rd.storage.usedMB = (parseFloat(rd.storage.usedMB) + docSizeMB).toFixed(1);
  rd.storage.percentage = Math.round((rd.storage.usedMB / rd.storage.totalMB) * 100);
  rd.storage.percentageText = `${rd.storage.percentage}%`;

  if (prevntivData.vitals.records) {
    prevntivData.vitals.records.value = `${rd.documents.length}`;
  }

  renderDeletedDocsList();
  renderRecordsList();
  showToast(`"${restoredDoc.title}" restored to My Documents.`);

  if (prevntivSIInstance) {
    prevntivSIInstance.renderOnScreenSummary(true);
  }
}

function previewRecord(docId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const doc = rd.documents.find(d => d.id === docId);
  if (!doc) return;

  const modal = document.getElementById("document-preview-modal");
  if (!modal) return;

  document.getElementById("preview-modal-title").textContent = doc.title;
  document.getElementById("preview-modal-category").textContent = doc.category;
  document.getElementById("preview-modal-size").textContent = doc.size;
  document.getElementById("preview-modal-date").textContent = doc.uploadDate;
  document.getElementById("preview-modal-issuer").textContent = doc.issuer;
  document.getElementById("preview-modal-access").textContent = doc.accessStatus;
  document.getElementById("preview-modal-snippet").textContent = doc.summary || "Clinical document registered and verified under patient encryption vault.";

  const badgeEl = document.getElementById("preview-modal-badge");
  if (badgeEl) {
    if (doc.badge) {
      badgeEl.textContent = `✓ ${doc.badge}`;
      badgeEl.style.display = "inline-block";
    } else {
      badgeEl.style.display = "none";
    }
  }

  const iconEl = document.getElementById("preview-modal-icon");
  if (iconEl) {
    iconEl.textContent = doc.type.toUpperCase();
    iconEl.className = doc.type === 'jpeg' ? 
      "w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shadow-2xs" :
      "w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs shadow-2xs";
  }

  const delBtn = document.getElementById("preview-modal-delete-btn");
  if (delBtn) {
    delBtn.onclick = () => deleteRecord(doc.id);
  }

  const downBtn = document.getElementById("preview-modal-download-btn");
  if (downBtn) {
    downBtn.onclick = () => downloadRecord(doc.id);
  }

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closePreviewModal() {
  const modal = document.getElementById("document-preview-modal");
  if (modal) modal.classList.add("hidden");
  document.body.style.overflow = "";
}

function downloadRecord(docId) {
  const rd = prevntivData.recordsDashboard;
  const doc = rd?.documents.find(d => d.id === docId);
  const title = doc ? doc.title : "Document.pdf";

  showToast(`Downloading "${title}" from secure vault...`);

  // Virtual file download trigger
  const dummyContent = `%PDF-1.4\n%Prevntiv Encrypted Clinical Record\nTitle: ${title}\nPatient: Priya Sharma (PRV-882-901)\nIssuer: ${doc ? doc.issuer : 'Prevntiv'}\nDate: ${doc ? doc.uploadDate : '26 June 2026'}\nSummary: ${doc ? doc.summary : ''}\n%%EOF`;
  const blob = new Blob([dummyContent], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", title);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function openUploadModal() {
  const modal = document.getElementById("upload-document-modal");
  if (modal) {
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}

function closeUploadModal() {
  const modal = document.getElementById("upload-document-modal");
  if (modal) {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) {
    document.getElementById("upload-filename-display").innerHTML = `Selected: <strong>${file.name}</strong> (${(file.size / (1024 * 1024)).toFixed(1)} MB)`;
    const titleInput = document.getElementById("upload-doc-title");
    if (titleInput && !titleInput.value) {
      titleInput.value = file.name;
    }
  }
}

function handleUploadDocument(e) {
  e.preventDefault();
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const title = escapeHtml(document.getElementById("upload-doc-title")?.value.trim() || "Uploaded_Document.pdf");
  const category = document.getElementById("upload-doc-category")?.value || "Other";
  const issuer = escapeHtml(document.getElementById("upload-doc-issuer")?.value.trim() || "Attending Physician");
  const accessType = document.querySelector('input[name="upload-access-type"]:checked')?.value || "shared";

  const isPrivate = accessType === "private";
  const newDoc = {
    id: `doc-${Date.now()}`,
    title: title,
    type: title.endsWith(".jpeg") || title.endsWith(".jpg") ? "jpeg" : "pdf",
    category: category,
    badge: "Verified Upload",
    badgeClass: "pill-badge-mint",
    size: "1.2 MB",
    sizeBytes: 1258291,
    uploadDate: "Today",
    issuer: issuer,
    issuerIcon: category === "Lab Result" ? "lab" : (category === "Insurance" ? "shield" : "hospital"),
    accessStatus: isPrivate ? "Private (Only you)" : "Shared with Dr. Amit Sharma",
    accessType: accessType,
    accessDoctors: isPrivate ? [] : ["Dr. Amit Sharma (Cardiology)"],
    isPrivate: isPrivate,
    summary: `Newly uploaded patient medical document in category: ${category}. Verified by Prevntiv gateway.`
  };

  rd.documents.unshift(newDoc);
  rd.storage.usedMB = (parseFloat(rd.storage.usedMB) + 1.2).toFixed(1);
  rd.storage.percentage = Math.round((rd.storage.usedMB / rd.storage.totalMB) * 100);
  rd.storage.percentageText = `${rd.storage.percentage}%`;

  if (prevntivData.vitals.records) {
    prevntivData.vitals.records.value = `${rd.documents.length}`;
  }

  closeUploadModal();
  renderRecordsList();
  showToast(`Successfully uploaded "${newDoc.title}" to secure vault!`);

  if (prevntivSIInstance) {
    prevntivSIInstance.renderOnScreenSummary(true);
  }
}

function openAccessModal() {
  const modal = document.getElementById("who-has-access-modal");
  if (modal) {
    renderDoctorAccessList();
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}

function closeAccessModal() {
  const modal = document.getElementById("who-has-access-modal");
  if (modal) {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

function renderDoctorAccessList() {
  const container = document.getElementById("access-doctors-list-container");
  if (!container || !prevntivData.recordsDashboard) return;

  const list = prevntivData.recordsDashboard.doctorAccessList || [];
  container.innerHTML = list.map(doc => `
    <div class="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center flex-shrink-0">
          ${doc.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
        </div>
        <div>
          <h4 class="font-bold text-slate-900 text-xs">${doc.name}</h4>
          <p class="text-[11px] text-slate-500">${doc.specialty} • ${doc.sharedDocsCount} documents accessible</p>
        </div>
      </div>
      <button type="button" onclick="toggleDoctorAccess('${doc.doctorId}')" class="px-3 py-1 rounded-full text-xs font-semibold ${doc.status === 'Active Access' ? 'bg-slate-100 text-rose-600 hover:bg-rose-50' : 'bg-emerald-100 text-[#029C6B] hover:bg-emerald-200'} transition-colors">
        ${doc.status === 'Active Access' ? 'Revoke Access' : 'Grant Access'}
      </button>
    </div>
  `).join('');
}

function toggleDoctorAccess(doctorId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const doc = rd.doctorAccessList.find(d => d.doctorId === doctorId);
  if (!doc) return;

  if (doc.status === "Active Access") {
    doc.status = "Revoked";
    showToast(`Revoked access for ${doc.name}. Documents encrypted.`);
  } else {
    doc.status = "Active Access";
    showToast(`Restored access permissions for ${doc.name}.`);
  }

  renderDoctorAccessList();
}

function openDeletedModal() {
  const modal = document.getElementById("recently-deleted-modal");
  if (modal) {
    renderDeletedDocsList();
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}

function closeDeletedModal() {
  const modal = document.getElementById("recently-deleted-modal");
  if (modal) {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
}

function renderDeletedDocsList() {
  const container = document.getElementById("deleted-docs-list-container");
  if (!container || !prevntivData.recordsDashboard) return;

  const deleted = prevntivData.recordsDashboard.recentlyDeleted || [];

  if (deleted.length === 0) {
    container.innerHTML = `
      <div class="py-12 text-center text-slate-400">
        <svg class="w-10 h-10 mx-auto text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        <p class="font-medium text-xs text-slate-600">Trash is empty</p>
        <p class="text-[11px] text-slate-400 mt-0.5">Deleted files will appear here for 30 days before being purged.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = deleted.map(doc => `
    <div class="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors">
      <div class="flex items-center gap-3 min-w-0">
        <span class="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
          ${doc.type.toUpperCase()}
        </span>
        <div class="min-w-0">
          <h4 class="font-bold text-slate-900 text-xs truncate">${doc.title}</h4>
          <p class="text-[11px] text-slate-400">${doc.size} • Deleted ${doc.deletedDate || 'recently'}</p>
        </div>
      </div>
      <button type="button" onclick="restoreRecord('${doc.id}')" class="px-3.5 py-1.5 rounded-xl bg-[#EDFAF5] hover:bg-[#E0F7ED] text-[#029C6B] font-bold text-xs border border-emerald-200 transition-colors flex items-center gap-1 flex-shrink-0">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
        <span>Restore</span>
      </button>
    </div>
  `).join('');
}

function emptyTrash() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || rd.recentlyDeleted.length === 0) return;

  const count = rd.recentlyDeleted.length;
  rd.recentlyDeleted = [];
  renderDeletedDocsList();
  showToast(`Purged ${count} deleted documents permanently.`);
}

function goToRecordsPage(pageNumber) {
  if (!prevntivData.recordsDashboard) return;
  prevntivData.recordsDashboard.currentPage = pageNumber;
  renderRecordsList();
  window.scrollTo({ top: 120, behavior: "smooth" });
}

function toggleSelectRecord(docId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const idx = rd.selectedDocIds.indexOf(docId);
  if (idx === -1) {
    rd.selectedDocIds.push(docId);
  } else {
    rd.selectedDocIds.splice(idx, 1);
  }

  const countEl = document.getElementById("records-selected-count");
  if (countEl) {
    countEl.textContent = `${rd.selectedDocIds.length} documents selected`;
  }
}

function selectAllRecords() {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;
  rd.selectedDocIds = getFilteredRecords().map(d => d.id);
  const countEl = document.getElementById("records-selected-count");
  if (countEl) countEl.textContent = `${rd.selectedDocIds.length} documents selected`;
  renderRecordsList();
}

function deselectAllRecords() {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;
  rd.selectedDocIds = [];
  const countEl = document.getElementById("records-selected-count");
  if (countEl) countEl.textContent = "0 documents selected";
  renderRecordsList();
}

function bulkDownloadRecords() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || rd.selectedDocIds.length === 0) {
    showToast("No documents selected to download.");
    return;
  }
  showToast(`Packaging ${rd.selectedDocIds.length} documents into encrypted ZIP archive...`);
  setTimeout(() => {
    showToast("Downloaded Prevntiv_Medical_Records_Vault.zip");
  }, 1000);
}

function bulkDeleteRecords() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || rd.selectedDocIds.length === 0) {
    showToast("No documents selected to delete.");
    return;
  }
  const toDelete = [...rd.selectedDocIds];
  toDelete.forEach(id => {
    const docIdx = rd.documents.findIndex(d => d.id === id);
    if (docIdx !== -1) {
      const deletedDoc = rd.documents.splice(docIdx, 1)[0];
      deletedDoc.deletedDate = "Just now";
      rd.recentlyDeleted.unshift(deletedDoc);
    }
  });

  rd.selectedDocIds = [];
  const countEl = document.getElementById("records-selected-count");
  if (countEl) countEl.textContent = "0 documents selected";

  if (prevntivData.vitals.records) {
    prevntivData.vitals.records.value = `${rd.documents.length}`;
  }

  renderRecordsList();
  showToast(`Moved ${toDelete.length} documents to Recently Deleted.`);
}

window.initRecordsScreen = initRecordsScreen;
window.getFilteredRecords = getFilteredRecords;
window.renderRecordsList = renderRecordsList;
window.renderRecordRow = renderRecordRow;
window.renderRecordGridCard = renderRecordGridCard;
window.deleteRecord = deleteRecord;
window.restoreRecord = restoreRecord;
window.previewRecord = previewRecord;
window.closePreviewModal = closePreviewModal;
window.downloadRecord = downloadRecord;
window.openUploadModal = openUploadModal;
window.closeUploadModal = closeUploadModal;
window.handleFileSelect = handleFileSelect;
window.handleUploadDocument = handleUploadDocument;
window.openAccessModal = openAccessModal;
window.closeAccessModal = closeAccessModal;
window.renderDoctorAccessList = renderDoctorAccessList;
window.toggleDoctorAccess = toggleDoctorAccess;
window.openDeletedModal = openDeletedModal;
window.closeDeletedModal = closeDeletedModal;
window.renderDeletedDocsList = renderDeletedDocsList;
window.emptyTrash = emptyTrash;
window.goToRecordsPage = goToRecordsPage;
window.toggleSelectRecord = toggleSelectRecord;
window.selectAllRecords = selectAllRecords;
window.deselectAllRecords = deselectAllRecords;
window.bulkDownloadRecords = bulkDownloadRecords;
window.bulkDeleteRecords = bulkDeleteRecords;

/**
 * 16. Upload a Document Screen Logic
 * Matches media_1795411274040_f333236b.png
 */
function initUploadScreen() {
  const dropzone = document.getElementById("upload-screen-dropzone");
  if (dropzone) {
    ["dragenter", "dragover"].forEach(evtName => {
      dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add("border-[#029C6B]", "bg-[#F0FAF5]");
      });
    });

    ["dragleave", "drop"].forEach(evtName => {
      dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("border-[#029C6B]", "bg-[#F0FAF5]");
      });
    });

    dropzone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleScreenFiles(e.dataTransfer.files);
      }
    });
  }

  renderStagedUploads();
}

function handleScreenFileSelect(e) {
  if (e && e.target && e.target.files && e.target.files.length > 0) {
    handleScreenFiles(e.target.files);
    e.target.value = ""; // reset file input for repeat selections
  }
}

function handleScreenFiles(fileList) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;
  if (!rd.stagedUploads) rd.stagedUploads = [];

  Array.from(fileList).forEach((f, idx) => {
    const ext = f.name.split(".").pop().toLowerCase();
    const sizeMb = (f.size / (1024 * 1024)).toFixed(1);
    const stagedItem = {
      id: "staged-" + Date.now() + "-" + idx,
      title: f.name,
      type: ext || "pdf",
      size: `${parseFloat(sizeMb) > 0 ? sizeMb : "0.5"} MB`,
      sizeBytes: f.size,
      status: "Ready to stage",
      category: ext === "pdf" ? "Lab Result" : ext === "jpeg" || ext === "jpg" ? "Insurance" : "Discharge Summary",
      issuer: "Dr. Lal PathLabs Diagnostic"
    };
    rd.stagedUploads.push(stagedItem);
  });

  const titleInput = document.getElementById("upload-form-title");
  if (titleInput && rd.stagedUploads.length > 0) {
    titleInput.value = rd.stagedUploads[rd.stagedUploads.length - 1].title;
  }

  renderStagedUploads();
  showToast(`Uploaded ${fileList[0].name} • Opening details...`);
  setTimeout(() => {
    goToUploadStep(2);
  }, 350);
}

function renderStagedUploads() {
  const container = document.getElementById("upload-staged-files-container");
  if (!container) return;

  const rd = prevntivData.recordsDashboard;
  const staged = rd?.stagedUploads || [];

  if (staged.length === 0) {
    container.innerHTML = `
      <div class="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 text-center text-xs text-slate-400 italic">
        No files staged yet. Drag and drop files above or click to browse.
      </div>
    `;
    const nextBtn = document.getElementById("upload-next-step-btn");
    if (nextBtn) {
      nextBtn.classList.add("opacity-50", "pointer-events-none");
    }
    return;
  }

  const nextBtn = document.getElementById("upload-next-step-btn");
  if (nextBtn) {
    nextBtn.classList.remove("opacity-50", "pointer-events-none");
  }

  container.innerHTML = staged.map(file => {
    const isImage = file.type === "jpeg" || file.type === "jpg" || file.type === "png";
    return `
      <div class="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200/70 rounded-2xl transition-all hover:bg-slate-100/60" id="staged-item-${file.id}">
        <div class="flex items-center gap-3 min-w-0">
          <!-- File Icon -->
          <div class="w-10 h-10 rounded-xl ${isImage ? 'bg-[#EDFAF5] text-[#029C6B]' : 'bg-red-50 text-red-500'} flex flex-col items-center justify-center font-bold text-[10px] uppercase shadow-2xs shrink-0">
            <svg class="w-4 h-4 mb-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <span>${(file.type || 'pdf').toUpperCase()}</span>
          </div>
          
          <!-- Title & Metadata -->
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-xs sm:text-sm font-bold text-slate-800 truncate max-w-[280px] sm:max-w-[360px]">${file.title}</span>
              <!-- Green Checkmark Circle matching reference image -->
              <svg class="w-4 h-4 text-[#029C6B] shrink-0" viewBox="0 0 20 20" fill="currentColor" title="Validated">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
              </svg>
            </div>
            <p class="text-[11px] text-slate-400 mt-0.5 font-medium">
              ${file.size || '2.4 MB'} • <span class="text-slate-500">${file.status || 'Ready to stage'}</span>
            </p>
          </div>
        </div>
        
        <!-- Direct Delete Button (Instead of 3 dots as requested by user) -->
        <button type="button" onclick="deleteStagedFile('${file.id}')" class="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer" title="Delete file from staging queue" aria-label="Delete staged file">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
    `;
  }).join("");
}

function deleteStagedFile(fileId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd || !rd.stagedUploads) return;
  const idx = rd.stagedUploads.findIndex(f => f.id === fileId);
  if (idx !== -1) {
    const removed = rd.stagedUploads.splice(idx, 1)[0];
    renderStagedUploads();
    showToast(`Removed "${removed.title}" from staging queue.`);
  }
}

function handleUploadBreadcrumb() {
  const step2 = document.getElementById("upload-step-2");
  if (step2 && !step2.classList.contains("hidden")) {
    goToUploadStep(1);
  } else {
    navigateTo("records");
  }
}

function deleteFileFromStep2() {
  const rd = prevntivData.recordsDashboard;
  if (rd) {
    rd.stagedUploads = [];
  }
  goToUploadStep(1);
  renderStagedUploads();
  showToast("Deleted document from staging queue.");
}

function goToUploadStep(step) {
  const step1 = document.getElementById("upload-step-1");
  const step2 = document.getElementById("upload-step-2");
  const breadcrumbText = document.getElementById("upload-breadcrumb-text");
  const rd = prevntivData.recordsDashboard;

  if (step === 2) {
    const staged = (rd?.stagedUploads && rd.stagedUploads.length > 0)
      ? rd.stagedUploads[0]
      : { id: "staged-default", title: "Blood_Test_Results_Q2.pdf", size: "2.4 MB", type: "pdf", issuer: "Dr. Amit Sharma" };

    const titleEl = document.getElementById("step2-file-title");
    if (titleEl) titleEl.textContent = staged.title;

    const sizeEl = document.getElementById("step2-file-size");
    if (sizeEl) sizeEl.textContent = staged.size;

    const badgeEl = document.getElementById("step2-file-badge");
    if (badgeEl) {
      const isImg = staged.type === "jpeg" || staged.type === "jpg" || staged.type === "png";
      badgeEl.className = isImg
        ? "w-9 h-9 rounded-lg bg-[#EDFAF5] border border-[#029C6B]/20 text-[#029C6B] font-bold text-[10px] flex items-center justify-center shrink-0 uppercase"
        : "w-9 h-9 rounded-lg bg-rose-50 border border-rose-100/80 text-rose-500 font-bold text-[10px] flex items-center justify-center shrink-0 uppercase";
    }

    if (breadcrumbText) {
      breadcrumbText.textContent = "Choose file";
    }

    step1?.classList.add("hidden");
    step2?.classList.remove("hidden");
    showToast("Step 2 of 2: Add Details for Record");
  } else {
    if (breadcrumbText) {
      breadcrumbText.textContent = "My Documents";
    }
    step2?.classList.add("hidden");
    step1?.classList.remove("hidden");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleCommitUpload(e) {
  if (e && e.preventDefault) e.preventDefault();
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const categorySelect = document.getElementById("upload-step2-category");
  const dateInput = document.getElementById("upload-step2-date");
  const doctorInput = document.getElementById("upload-step2-doctor");
  const notesInput = document.getElementById("upload-step2-notes");

  const selectedCategory = categorySelect?.value;
  if (!selectedCategory) {
    showToast("Please select a document category.");
    categorySelect?.focus();
    return;
  }

  const staged = (rd.stagedUploads && rd.stagedUploads.length > 0) ? rd.stagedUploads[0] : null;
  const docTitle = escapeHtml(staged?.title || "Blood_Test_Results_Q2.pdf");
  const docDate = escapeHtml(dateInput?.value.trim() || "26 June 2026");
  const docDoctor = escapeHtml(doctorInput?.value.trim() || "Dr. Amit Sharma");
  const docNotes = escapeHtml(notesInput?.value.trim() || "");

  // Map category to standard badge label
  let displayCategory = "Lab Result";
  if (selectedCategory === "lab report") displayCategory = "Lab Result";
  else if (selectedCategory === "Prescription") displayCategory = "Prescription";
  else if (selectedCategory === "diet chart") displayCategory = "Diet Chart";

  const newDoc = {
    id: "doc-" + Date.now(),
    title: docTitle,
    type: staged?.type || "pdf",
    category: displayCategory,
    size: staged?.size || "2.4 MB",
    sizeBytes: staged?.sizeBytes || 2516582,
    uploadDate: docDate,
    status: "Finalized",
    statusColor: "emerald",
    sharedWith: "Shared with Dr. Amit Sharma & 1 other",
    isPrivate: false,
    issuer: `Issued by ${docDoctor}`,
    notes: docNotes
  };

  rd.documents.unshift(newDoc);
  rd.totalDocuments = rd.documents.length;

  const addedMb = staged?.size ? parseFloat(staged.size) || 2.4 : 2.4;
  rd.storageUsedMb = (parseFloat(rd.storageUsedMb || "42.8") + addedMb).toFixed(1);
  rd.storagePercent = Math.min(100, Math.round((parseFloat(rd.storageUsedMb) / parseFloat(rd.storageLimitMb || 500)) * 100));

  // Reset staged uploads
  rd.stagedUploads = [];

  // Reset inputs
  if (categorySelect) categorySelect.selectedIndex = 0;
  if (dateInput) dateInput.value = "";
  if (doctorInput) doctorInput.value = "";
  if (notesInput) notesInput.value = "";

  if (prevntivData.vitals.records) {
    prevntivData.vitals.records.value = `${rd.documents.length}`;
  }

  navigateTo("records");
  showToast(`Successfully uploaded "${docTitle}" (${displayCategory}) to Prevntiv Vault!`);
}

window.initUploadScreen = initUploadScreen;
window.renderStagedUploads = renderStagedUploads;
window.deleteStagedFile = deleteStagedFile;
window.deleteFileFromStep2 = deleteFileFromStep2;
window.handleUploadBreadcrumb = handleUploadBreadcrumb;
window.handleScreenFileSelect = handleScreenFileSelect;
window.handleScreenFiles = handleScreenFiles;
window.goToUploadStep = goToUploadStep;
window.handleCommitUpload = handleCommitUpload;

/**
 * 17. Recently Deleted Screen Logic
 * Matches media_1795413501710_87960fd6.png
 */
function renderDeletedScreenList() {
  const container = document.getElementById("deleted-screen-list-container");
  if (!container) return;

  const rd = prevntivData.recordsDashboard;
  const deleted = rd?.recentlyDeleted || [];

  if (deleted.length === 0) {
    container.innerHTML = `
      <div class="py-12 text-center">
        <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </div>
        <h4 class="text-base font-bold text-slate-800">Trash bin is empty</h4>
        <p class="text-xs text-slate-400 mt-1 mb-4">No deleted documents in the 30-day recovery window.</p>
        <button type="button" onclick="navigateTo('records')" class="px-5 py-2 rounded-full bg-[#029C6B] text-white font-bold text-xs hover:bg-[#02855b] transition-all cursor-pointer">
          Return to My Documents
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = deleted.map(doc => {
    const isBlue = doc.iconColor === "blue" || doc.category === "Prescription";
    return `
      <div class="flex items-center justify-between py-3.5 first:pt-0 last:pb-0 border-b border-slate-100 last:border-b-0 gap-4 transition-all" id="del-screen-row-${doc.id}">
        <!-- Left: File Badge & Info -->
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-10 h-10 rounded-xl ${isBlue ? 'bg-sky-50 border border-sky-100 text-sky-600' : 'bg-rose-50 border border-rose-100 text-rose-500'} flex flex-col items-center justify-center font-bold text-[9px] uppercase shadow-2xs shrink-0">
            <svg class="w-4 h-4 mb-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <span>${(doc.type || 'pdf').toUpperCase()}</span>
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold text-slate-800 truncate">${doc.title}</h3>
            <p class="text-xs text-slate-400 mt-0.5 font-normal">
              Deleted ${doc.deletedDate || '12 July 2026'} • <span class="text-slate-500 font-medium">${doc.daysLeft ? doc.daysLeft + ' days left' : '30 days left'}</span>
            </p>
          </div>
        </div>

        <!-- Right: Actions (Restore Pill & Delete forever Link) -->
        <div class="flex items-center gap-4 shrink-0">
          <button type="button" onclick="restoreDeletedScreenItem('${doc.id}')" class="px-5 py-2 rounded-full bg-[#5CF2B8] hover:bg-[#48E5A7] text-[#0F172A] font-bold text-xs sm:text-sm shadow-2xs transition-all cursor-pointer hover:shadow-xs" title="Restore document to vault">
            Restore
          </button>
          <button type="button" onclick="deleteForeverScreenItem('${doc.id}')" class="text-xs sm:text-sm font-semibold text-rose-600 hover:text-rose-700 hover:underline transition-colors cursor-pointer" title="Permanently delete document">
            Delete forever
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function restoreDeletedScreenItem(docId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;
  const idx = rd.recentlyDeleted.findIndex(d => d.id === docId);
  if (idx !== -1) {
    const doc = rd.recentlyDeleted.splice(idx, 1)[0];
    doc.uploadDate = "Restored just now";
    doc.status = "Finalized";
    doc.statusColor = "emerald";
    doc.sharedWith = "Private (Only you)";
    rd.documents.unshift(doc);
    rd.totalDocuments = rd.documents.length;

    renderDeletedScreenList();
    renderRecordsList();
    showToast(`Restored "${doc.title}" to My Documents.`);
  }
}

function deleteForeverScreenItem(docId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;
  const idx = rd.recentlyDeleted.findIndex(d => d.id === docId);
  if (idx !== -1) {
    const doc = rd.recentlyDeleted.splice(idx, 1)[0];
    renderDeletedScreenList();
    showToast(`Permanently purged "${doc.title}" from trash.`);
  }
}

function emptyRecentlyDeletedScreen() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || rd.recentlyDeleted.length === 0) {
    showToast("Trash bin is already empty.");
    return;
  }
  const count = rd.recentlyDeleted.length;
  rd.recentlyDeleted = [];
  renderDeletedScreenList();
  showToast(`Permanently deleted ${count} item(s) from trash.`);
}

window.renderDeletedScreenList = renderDeletedScreenList;
window.restoreDeletedScreenItem = restoreDeletedScreenItem;
window.deleteForeverScreenItem = deleteForeverScreenItem;
window.emptyRecentlyDeletedScreen = emptyRecentlyDeletedScreen;

/**
 * 23. WHO HAS ACCESS SCREEN INTERACTIVITY & GOVERNANCE
 * Matches media_1795433839782_a0b44f46.png
 */
function renderAccessScreenCards() {
  const container = document.getElementById("access-cards-container");
  const banner = document.getElementById("access-pending-banner");
  const countText = document.getElementById("access-pending-count-text");
  const rd = prevntivData.recordsDashboard;

  if (!container || !rd) return;

  // Update Pending Access Requests Banner
  const pending = rd.pendingAccessRequests || [];
  if (banner && countText) {
    if (pending.length > 0) {
      banner.classList.remove("hidden");
      countText.textContent = `${pending.length} request${pending.length > 1 ? 's are' : ' is'} waiting for your answer`;
    } else {
      banner.classList.add("hidden");
    }
  }

  // Update header Approve Access button badge
  const approveBadge = document.getElementById("approve-access-badge");
  if (approveBadge) {
    if (pending.length > 0) {
      approveBadge.textContent = pending.length;
      approveBadge.classList.remove("hidden");
    } else {
      approveBadge.classList.add("hidden");
    }
  }

  const entities = rd.accessEntities || [];
  if (entities.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-500 shadow-xs">
        <div class="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-[#029C6B] flex items-center justify-center mb-3">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
          </svg>
        </div>
        <p class="text-sm font-bold text-slate-800">No active healthcare access permissions</p>
        <p class="text-xs text-slate-400 mt-1 mb-4">Grant access to trusted physicians or hospitals to share diagnostic records securely.</p>
        <button type="button" onclick="openGiveAccessModal()" class="px-5 py-2.5 rounded-full bg-[#029C6B] text-white font-bold text-xs hover:bg-[#02855b] transition-all cursor-pointer">
          + Give Access
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = entities.map(entity => {
    // Icon selection
    let iconHtml = "";
    if (entity.iconType === "hospital") {
      iconHtml = `
        <div class="w-12 h-12 rounded-full bg-[#F3EFFE] text-[#7C3AED] flex items-center justify-center shrink-0">
          <svg class="w-5 h-5 text-[#7C3AED]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 3l9 7H3l9-7z"/>
          </svg>
        </div>
      `;
    } else {
      iconHtml = `
        <div class="w-12 h-12 rounded-full bg-[#EDFAF5] text-[#029C6B] flex items-center justify-center shrink-0">
          <svg class="w-5 h-5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
          </svg>
        </div>
      `;
    }

    // Expiry badge
    let expiryHtml = "";
    if (entity.isExpiringSoon) {
      expiryHtml = `
        <div class="text-xs sm:text-sm text-amber-600 font-medium flex items-center gap-1.5 mt-0.5">
          <svg class="w-4 h-4 text-amber-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9"/>
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 7v5l3 2"/>
          </svg>
          <span>${entity.expiry}</span>
        </div>
      `;
    } else {
      expiryHtml = `<div class="text-xs sm:text-sm text-slate-400 mt-0.5 font-normal">${entity.expiry}</div>`;
    }

    return `
      <div class="bg-white rounded-2xl border border-slate-200/70 p-5 sm:px-7 sm:py-5 shadow-xs hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4" id="access-entity-card-${entity.id}">
        <!-- Left: Avatar, Name & Role -->
        <div class="flex items-center gap-4 min-w-0 flex-1">
          ${iconHtml}
          <div class="min-w-0">
            <h3 class="font-bold text-[#0F172A] text-sm sm:text-base tracking-tight truncate">${entity.name}</h3>
            <p class="text-xs sm:text-sm text-slate-500 font-normal mt-0.5 truncate">${entity.role}</p>
          </div>
        </div>

        <!-- Middle: Scope & Expiry -->
        <div class="sm:w-44 text-left shrink-0">
          <div class="font-bold text-[#0F172A] text-xs sm:text-sm">${entity.scope}</div>
          ${expiryHtml}
        </div>

        <!-- Right: Access Log & Manage Buttons -->
        <div class="shrink-0 flex items-center gap-2.5 justify-end flex-wrap sm:flex-nowrap">
          <button type="button" onclick="openAuthorityAccessLog('${entity.id}')" class="px-5 py-2 rounded-full border border-slate-700 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm transition-all cursor-pointer hover:shadow-xs" title="View access log for ${entity.name}">
            Access Log
          </button>
          <button type="button" onclick="manageEntityAccess('${entity.id}')" class="px-5 py-2 rounded-full border border-slate-700 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm transition-all cursor-pointer">
            Manage
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// Global reference for active entity being managed
let activeManagedEntityId = null;

function manageEntityAccess(entityId) {
  navigateTo("manage-access", entityId);
}

function closeManageEntityModal() {
  closeModal("manage-entity-access-modal");
  activeManagedEntityId = null;
}

function saveEntityAccessScope() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || !activeManagedEntityId) return;

  const entity = rd.accessEntities.find(e => e.id === activeManagedEntityId);
  if (entity) {
    const scopeSelect = document.getElementById("manage-access-scope-select");
    const expirySelect = document.getElementById("manage-access-expiry-select");

    if (scopeSelect) entity.scope = scopeSelect.value;
    if (expirySelect && expirySelect.value) {
      if (expirySelect.value === "No expiry") {
        entity.expiry = "No expiry";
        entity.isExpiringSoon = false;
      } else if (expirySelect.value === "Expires 26 July 2026") {
        entity.expiry = "Expires 26 July 2026";
        entity.isExpiringSoon = false;
      } else if (expirySelect.value === "Expires in 7 days") {
        entity.expiry = "Expires in 7 days";
        entity.isExpiringSoon = true;
      } else {
        entity.expiry = expirySelect.value;
        entity.isExpiringSoon = false;
      }
    }

    renderAccessScreenCards();
    closeManageEntityModal();
    showToast(`Updated access permissions for ${entity.name}.`);
  }
}

function revokeEntityAccess() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || !activeManagedEntityId) return;

  const idx = rd.accessEntities.findIndex(e => e.id === activeManagedEntityId);
  if (idx !== -1) {
    const entity = rd.accessEntities.splice(idx, 1)[0];
    renderAccessScreenCards();
    closeManageEntityModal();
    showToast(`Revoked medical records access from ${entity.name}.`);
  }
}

function openGiveAccessModal() {
  const form = document.getElementById("give-access-form");
  if (form) form.reset();
  openModal("give-access-modal");
}

function closeGiveAccessModal() {
  closeModal("give-access-modal");
}

function submitGiveAccessForm(e) {
  if (e) e.preventDefault();
  const nameInput = document.getElementById("give-access-entity-name");
  const roleInput = document.getElementById("give-access-entity-role");
  const scopeSelect = document.getElementById("give-access-scope-select");
  const expirySelect = document.getElementById("give-access-expiry-select");
  const typeSelect = document.getElementById("give-access-type-select");

  const name = escapeHtml(nameInput ? nameInput.value.trim() : "");
  const role = escapeHtml(roleInput ? roleInput.value.trim() : "");
  const scope = scopeSelect ? scopeSelect.value : "Everything";
  const expiry = expirySelect ? expirySelect.value : "Expires in 1 year";
  const iconType = typeSelect ? typeSelect.value : "doctor";

  if (!name) {
    showToast("Please enter a doctor, clinic or hospital name.");
    return;
  }

  const rd = prevntivData.recordsDashboard;
  if (rd) {
    rd.accessEntities.push({
      id: "access-" + Date.now(),
      name: name,
      role: role || (iconType === "hospital" ? "Hospital Network & Emergency" : "Specialist Physician"),
      scope: scope,
      expiry: expiry,
      isExpiringSoon: expiry.includes("7 days"),
      iconType: iconType
    });

    renderAccessScreenCards();
    closeGiveAccessModal();
    showToast(`Access granted to ${name} (${scope}).`);
  }
}

function openReviewRequestsModal() {
  renderPendingRequestsList();
  openModal("review-requests-modal");
}

function closeReviewRequestsModal() {
  closeModal("review-requests-modal");
}

function renderPendingRequestsList() {
  const container = document.getElementById("pending-requests-list-container");
  const rd = prevntivData.recordsDashboard;
  if (!container || !rd) return;

  const pending = rd.pendingAccessRequests || [];
  if (pending.length === 0) {
    container.innerHTML = `
      <div class="p-6 text-center text-slate-500">
        <p class="text-sm font-semibold text-slate-700">No pending access requests.</p>
        <p class="text-xs text-slate-400 mt-1">All provider requests have been reviewed.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = pending.map(req => {
    return `
      <div class="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border-b border-slate-100 last:border-b-0" id="pending-req-row-${req.id}">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-10 h-10 rounded-full bg-emerald-50 text-[#029C6B] flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
            </svg>
          </div>
          <div class="min-w-0">
            <h4 class="font-bold text-slate-800 text-sm truncate">${req.name}</h4>
            <p class="text-xs text-slate-500 truncate">${req.role}</p>
            <p class="text-[11px] text-[#029C6B] font-semibold mt-0.5">Requested: ${req.scope} • ${req.requestedDate}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button type="button" onclick="approveAccessRequest('${req.id}')" class="px-4 py-1.5 rounded-full bg-[#029C6B] hover:bg-[#02855b] text-white font-bold text-xs transition-colors cursor-pointer">
            Approve
          </button>
          <button type="button" onclick="denyAccessRequest('${req.id}')" class="px-4 py-1.5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-600 font-bold text-xs transition-colors cursor-pointer">
            Decline
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function approveAccessRequest(reqId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const idx = (rd.pendingAccessRequests || []).findIndex(r => r.id === reqId);
  if (idx !== -1) {
    const req = rd.pendingAccessRequests.splice(idx, 1)[0];
    rd.accessEntities.push({
      id: "access-" + Date.now(),
      name: req.name,
      role: req.role,
      scope: req.scope,
      expiry: "Expires 26 July 2026",
      isExpiringSoon: false,
      iconType: req.name.includes("Hospital") ? "hospital" : "doctor"
    });

    renderPendingRequestsList();
    renderAccessScreenCards();
    showToast(`Approved access request for ${req.name}.`);

    if (rd.pendingAccessRequests.length === 0) {
      setTimeout(() => closeReviewRequestsModal(), 600);
    }
  }
}

function denyAccessRequest(reqId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const idx = (rd.pendingAccessRequests || []).findIndex(r => r.id === reqId);
  if (idx !== -1) {
    const req = rd.pendingAccessRequests.splice(idx, 1)[0];
    renderPendingRequestsList();
    renderAccessScreenCards();
    showToast(`Declined request from ${req.name}.`);

    if (rd.pendingAccessRequests.length === 0) {
      setTimeout(() => closeReviewRequestsModal(), 600);
    }
  }
}

function openAccessAuditModal() {
  openModal("access-audit-log-modal");
}

function closeAccessAuditModal() {
  closeModal("access-audit-log-modal");
}

window.renderAccessScreenCards = renderAccessScreenCards;
window.manageEntityAccess = manageEntityAccess;
window.closeManageEntityModal = closeManageEntityModal;
window.saveEntityAccessScope = saveEntityAccessScope;
window.revokeEntityAccess = revokeEntityAccess;
window.openGiveAccessModal = openGiveAccessModal;
window.closeGiveAccessModal = closeGiveAccessModal;
window.submitGiveAccessForm = submitGiveAccessForm;
window.openReviewRequestsModal = openReviewRequestsModal;
window.closeReviewRequestsModal = closeReviewRequestsModal;
window.approveAccessRequest = approveAccessRequest;
window.denyAccessRequest = denyAccessRequest;
window.openAccessAuditModal = openAccessAuditModal;
window.closeAccessAuditModal = closeAccessAuditModal;

/**
 * 24. MANAGE HEALTHCARE AUTHORITY ACCESS SCREEN
 * Exact match to media_1795436363169_d1654cf4.png
 */
let currentManageMode = "granular"; // "everything" or "granular"
let currentManageDuration = "30 days";

function renderManageAccessScreen(entityId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const targetId = entityId || activeManagedEntityId || "access-1";
  activeManagedEntityId = targetId;
  const entity = (rd.accessEntities || []).find(e => e.id === targetId) || rd.accessEntities[0];
  if (!entity) return;

  // Header / Entity profile card
  const nameEl = document.getElementById("manage-screen-entity-name");
  const roleEl = document.getElementById("manage-screen-entity-role");
  const sinceEl = document.getElementById("manage-screen-access-since");
  const avatarEl = document.getElementById("manage-authority-avatar");

  if (nameEl) nameEl.textContent = entity.name;
  if (roleEl) roleEl.textContent = entity.role;
  if (sinceEl) sinceEl.textContent = `Has access since ${entity.accessSince || '12 June 2026'}`;

  // Avatar icon
  if (avatarEl) {
    if (entity.iconType === "hospital") {
      avatarEl.className = "w-14 h-14 rounded-2xl bg-[#F3EFFE] text-[#7C3AED] flex items-center justify-center shrink-0 shadow-2xs";
      avatarEl.innerHTML = `
        <svg class="w-7 h-7 text-[#7C3AED]" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18M3 10h18M5 10v11M9 10v11M15 10v11M19 10v11M12 3l9 7H3l9-7z"/>
        </svg>
      `;
    } else {
      avatarEl.className = "w-14 h-14 rounded-2xl bg-[#A7F3D0]/60 text-[#029C6B] flex items-center justify-center shrink-0 shadow-2xs";
      avatarEl.innerHTML = `
        <svg class="w-7 h-7 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 4.5v5.25a6.75 6.75 0 0013.5 0V4.5M7 4.5h-2.5m15 0H17M11.25 16.5v2.25a2.25 2.25 0 002.25 2.25h.75a2.25 2.25 0 002.25-2.25v-1.5m0 0a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z"/>
        </svg>
      `;
    }
  }

  // Set mode (defaults to "granular" as shown in screenshot)
  currentManageMode = entity.accessMode || "granular";
  updateManageModeUI(currentManageMode);

  // Set duration (defaults to "30 days" as shown in screenshot)
  currentManageDuration = entity.duration || "30 days";
  updateManageDurationUI(currentManageDuration);

  // Update categories UI
  updateManageCategoriesUI(entity);
}

function setManageAccessMode(mode) {
  currentManageMode = mode;
  updateManageModeUI(mode);
}

function updateManageModeUI(mode) {
  const everythingCard = document.getElementById("manage-mode-everything-card");
  const everythingRadio = document.getElementById("manage-mode-everything-radio");
  const granularCard = document.getElementById("manage-mode-granular-card");
  const granularRadio = document.getElementById("manage-mode-granular-radio");
  const granularCategories = document.getElementById("manage-granular-categories-card");

  if (mode === "everything") {
    if (everythingCard) everythingCard.className = "bg-white rounded-2xl border-2 border-[#029C6B] p-5 cursor-pointer transition-all shadow-xs flex items-start justify-between gap-3";
    if (everythingRadio) {
      everythingRadio.className = "w-5 h-5 rounded-full bg-[#029C6B] text-white flex items-center justify-center shrink-0 mt-0.5";
      everythingRadio.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
    }

    if (granularCard) granularCard.className = "bg-white rounded-2xl border border-slate-200/80 p-5 cursor-pointer hover:border-slate-300 transition-all flex items-start justify-between gap-3";
    if (granularRadio) {
      granularRadio.className = "w-5 h-5 rounded-full border border-slate-300 shrink-0 mt-0.5 flex items-center justify-center";
      granularRadio.innerHTML = "";
    }

    if (granularCategories) {
      granularCategories.classList.add("opacity-50", "pointer-events-none");
    }
  } else {
    // Granular mode selected
    if (granularCard) granularCard.className = "bg-white rounded-2xl border-2 border-[#029C6B] p-5 cursor-pointer transition-all shadow-xs flex items-start justify-between gap-3";
    if (granularRadio) {
      granularRadio.className = "w-5 h-5 rounded-full bg-[#029C6B] text-white flex items-center justify-center shrink-0 mt-0.5";
      granularRadio.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
    }

    if (everythingCard) everythingCard.className = "bg-white rounded-2xl border border-slate-200/80 p-5 cursor-pointer hover:border-slate-300 transition-all flex items-start justify-between gap-3";
    if (everythingRadio) {
      everythingRadio.className = "w-5 h-5 rounded-full border border-slate-300 shrink-0 mt-0.5 flex items-center justify-center";
      everythingRadio.innerHTML = "";
    }

    if (granularCategories) {
      granularCategories.classList.remove("opacity-50", "pointer-events-none");
    }
  }
}

function setManageDuration(dur) {
  currentManageDuration = dur;
  updateManageDurationUI(dur);
}

function updateManageDurationUI(dur) {
  const pillMap = {
    "7 days": "dur-btn-7days",
    "30 days": "dur-btn-30days",
    "90 days": "dur-btn-90days",
    "No expiry": "dur-btn-noexpiry",
    "Pick a date": "dur-btn-custom"
  };

  Object.entries(pillMap).forEach(([key, btnId]) => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    if (key === dur) {
      btn.className = "duration-pill px-5 sm:px-6 py-2 rounded-full bg-[#029C6B] text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer flex items-center gap-1.5";
      // Icon color white if custom
      const svg = btn.querySelector("svg");
      if (svg) svg.className = "w-4 h-4 text-white";
    } else {
      btn.className = "duration-pill px-4 sm:px-5 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5";
      const svg = btn.querySelector("svg");
      if (svg) svg.className = "w-4 h-4 text-slate-500";
    }
  });
}

function updateManageCategoriesUI(entity) {
  if (!entity) return;

  const cats = entity.categories || {
    documents: { name: "Documents", state: "checked", count: "5 documents" },
    labReports: { name: "Lab Reports", state: "partial", count: "2 of 4 reports" },
    prescriptions: { name: "Prescriptions", state: "checked", count: "All prescriptions" },
    appointments: { name: "Appointments", state: "checked", count: "All appointments" },
    clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Vitals & diagnoses only" }
  };

  Object.entries(cats).forEach(([catKey, catData]) => {
    const checkboxEl = document.getElementById(`cat-checkbox-${catKey}`);
    const countEl = document.getElementById(`cat-count-${catKey}`);

    if (countEl && catData.count) countEl.textContent = catData.count;

    if (checkboxEl) {
      if (catData.state === "checked") {
        checkboxEl.className = "w-5 h-5 rounded-md bg-[#029C6B] text-white flex items-center justify-center shrink-0";
        checkboxEl.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
      } else if (catData.state === "partial") {
        checkboxEl.className = "w-5 h-5 rounded-md bg-[#029C6B] text-white flex items-center justify-center shrink-0";
        checkboxEl.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4"/></svg>`;
      } else {
        checkboxEl.className = "w-5 h-5 rounded-md border border-slate-300 bg-white flex items-center justify-center shrink-0";
        checkboxEl.innerHTML = "";
      }
    }
  });
}

function toggleCategoryAccess(catKey) {
  const rd = prevntivData.recordsDashboard;
  if (!rd || !activeManagedEntityId) return;
  const entity = (rd.accessEntities || []).find(e => e.id === activeManagedEntityId);
  if (!entity) return;

  if (!entity.categories) {
    entity.categories = {
      documents: { name: "Documents", state: "checked", count: "5 documents" },
      labReports: { name: "Lab Reports", state: "partial", count: "2 of 4 reports" },
      prescriptions: { name: "Prescriptions", state: "checked", count: "All prescriptions" },
      appointments: { name: "Appointments", state: "checked", count: "All appointments" },
      clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Vitals & diagnoses only" }
    };
  }

  if (!entity.categories[catKey]) {
    entity.categories[catKey] = { name: catKey, state: "checked", count: "All records" };
  }

  const current = entity.categories[catKey].state;
  let next = "checked";
  if (current === "checked") next = "unchecked";
  else if (current === "unchecked") next = "partial";
  else if (current === "partial") next = "checked";

  entity.categories[catKey].state = next;
  updateManageCategoriesUI(entity);
  showToast(`Updated ${entity.categories[catKey].name} category permissions.`);
}

function saveManageScreenChanges() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || !activeManagedEntityId) return;
  const entity = (rd.accessEntities || []).find(e => e.id === activeManagedEntityId);
  if (!entity) return;

  entity.accessMode = currentManageMode;
  entity.duration = currentManageDuration;

  if (currentManageMode === "everything") {
    entity.scope = "Everything";
  } else {
    const cats = Object.values(entity.categories || {});
    const activeCats = cats.filter(c => c.state !== "unchecked").length;
    entity.scope = `Only what I choose (${activeCats} of ${cats.length || 5})`;
  }

  if (currentManageDuration === "No expiry") {
    entity.expiry = "No expiry";
    entity.isExpiringSoon = false;
  } else if (currentManageDuration.includes("7 days")) {
    entity.expiry = "Expires in 7 days";
    entity.isExpiringSoon = true;
  } else if (currentManageDuration === "30 days") {
    entity.expiry = "Expires in 30 days";
    entity.isExpiringSoon = false;
  } else if (currentManageDuration === "90 days") {
    entity.expiry = "Expires in 90 days";
    entity.isExpiringSoon = false;
  } else {
    entity.expiry = currentManageDuration;
    entity.isExpiringSoon = false;
  }

  showToast(`Saved access permissions for ${entity.name}`);
  navigateTo("access");
}

function revokeAccessFromManageScreen() {
  const rd = prevntivData.recordsDashboard;
  if (!rd || !activeManagedEntityId) return;

  const idx = (rd.accessEntities || []).findIndex(e => e.id === activeManagedEntityId);
  if (idx !== -1) {
    const removed = rd.accessEntities.splice(idx, 1)[0];
    showToast(`Revoked all medical records access from ${removed.name}`);
    navigateTo("access");
  }
}

window.renderManageAccessScreen = renderManageAccessScreen;
window.setManageAccessMode = setManageAccessMode;
window.setManageDuration = setManageDuration;
window.toggleCategoryAccess = toggleCategoryAccess;
window.saveManageScreenChanges = saveManageScreenChanges;
window.revokeAccessFromManageScreen = revokeAccessFromManageScreen;

/**
 * 25. ACCESS REQUESTS DASHBOARD SCREEN
 * Exact match to media_1795444332517_5b829a17.png
 */
function renderAccessRequestsScreen() {
  const container = document.getElementById("access-requests-container");
  const rd = prevntivData.recordsDashboard;
  if (!container || !rd) return;

  const requests = rd.pendingAccessRequests || [];
  if (requests.length === 0) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-slate-500 shadow-xs">
        <div class="w-12 h-12 mx-auto rounded-full bg-emerald-50 text-[#029C6B] flex items-center justify-center mb-3">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
        </div>
        <p class="text-sm font-bold text-slate-800">No pending access requests</p>
        <p class="text-xs text-slate-400 mt-1 mb-4">All healthcare authority requests have been reviewed.</p>
        <button type="button" onclick="navigateTo('access')" class="px-5 py-2.5 rounded-full bg-[#029C6B] text-white font-bold text-xs hover:bg-[#02855b] transition-all cursor-pointer">
          Return to Who Has Access
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = requests.map(req => {
    let iconHtml = "";
    if (req.iconType === "clinic") {
      iconHtml = `
        <svg class="w-6 h-6 text-slate-800 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
        </svg>
      `;
    } else {
      iconHtml = `
        <svg class="w-6 h-6 text-slate-800 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 4.5v5.25a6.75 6.75 0 0013.5 0V4.5M7 4.5h-2.5m15 0H17M11.25 16.5v2.25a2.25 2.25 0 002.25 2.25h.75a2.25 2.25 0 002.25-2.25v-1.5m0 0a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z"/>
        </svg>
      `;
    }

    return `
      <div class="bg-white rounded-2xl border border-slate-200/70 p-6 sm:p-7 shadow-xs hover:shadow-sm transition-all" id="request-card-${req.id}">
        <!-- Top Row: Icon + Name/Role & Date -->
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-center gap-3.5 min-w-0">
            ${iconHtml}
            <div class="min-w-0">
              <h3 class="font-bold text-[#0F172A] text-base sm:text-lg tracking-tight truncate">${req.name}</h3>
              <p class="text-xs sm:text-sm text-slate-500 font-normal mt-0.5 truncate">${req.role}</p>
            </div>
          </div>
          <div class="text-xs sm:text-sm text-slate-500 font-normal shrink-0">
            ${req.date || "26 June 2026"}
          </div>
        </div>

        <!-- Middle Details: Wants & Quoted Clinical Purpose -->
        <div class="mt-4 pl-9">
          <p class="text-xs sm:text-sm text-slate-800 font-normal">
            <strong class="font-bold text-slate-900">Wants:</strong> ${req.wants || "Lab Reports, Prescriptions"}
          </p>
          <p class="text-xs sm:text-sm text-slate-600 italic mt-1.5">
            “${req.quote || 'Clinical review'}”
          </p>
        </div>

        <!-- Bottom Actions: Approve, Choose what to share (with Drop Box), Deny -->
        <div class="flex items-center gap-6 sm:gap-8 mt-6 pl-9 relative">
          <button type="button" onclick="approveRequestFromScreen('${req.id}')" class="text-xs sm:text-sm font-bold text-slate-900 hover:text-[#029C6B] transition-colors cursor-pointer">
            Approve
          </button>

          <!-- Drop Box Container -->
          <div class="relative inline-block" id="share-dropbox-container-${req.id}">
            <button type="button" onclick="toggleShareDropbox('${req.id}', event)" class="px-5 py-2 rounded-full border border-slate-700 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm transition-all cursor-pointer shadow-2xs flex items-center gap-1.5" id="share-dropbox-btn-${req.id}">
              <span>Choose what to share</span>
              <svg class="w-3.5 h-3.5 text-slate-500 transition-transform duration-200" id="share-dropbox-chevron-${req.id}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>

            <!-- The Drop Box Menu with user-requested categories -->
            <div id="share-dropbox-menu-${req.id}" class="hidden absolute left-0 top-full mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 text-left transition-all">
              <div class="px-3 py-2 border-b border-slate-100 mb-1">
                <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Share Categories</span>
                <span class="text-xs text-slate-600 font-medium">Select categories for ${req.name}:</span>
              </div>

              <!-- Option 1: Choose lab reports -->
              <button type="button" onclick="toggleCategoryInDropbox('${req.id}', 'labReports', event)" class="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer group">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-lg bg-emerald-50 text-[#029C6B] flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>
                  </span>
                  <span>Choose lab reports</span>
                </div>
                <span id="dropbox-check-${req.id}-labReports" class="w-5 h-5 rounded-md bg-[#029C6B] text-white flex items-center justify-center shrink-0">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                </span>
              </button>

              <!-- Option 2: Choose prescriptions -->
              <button type="button" onclick="toggleCategoryInDropbox('${req.id}', 'prescriptions', event)" class="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer group">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-lg bg-emerald-50 text-[#029C6B] flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                  </span>
                  <span>Choose prescriptions</span>
                </div>
                <span id="dropbox-check-${req.id}-prescriptions" class="w-5 h-5 rounded-md bg-[#029C6B] text-white flex items-center justify-center shrink-0">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                </span>
              </button>

              <!-- Option 3: Choose documents -->
              <button type="button" onclick="toggleCategoryInDropbox('${req.id}', 'documents', event)" class="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer group">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-lg bg-emerald-50 text-[#029C6B] flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"/></svg>
                  </span>
                  <span>Choose documents</span>
                </div>
                <span id="dropbox-check-${req.id}-documents" class="w-5 h-5 rounded-md border border-slate-300 bg-white flex items-center justify-center shrink-0">
                </span>
              </button>

              <!-- Option 4: Choose appointments -->
              <button type="button" onclick="toggleCategoryInDropbox('${req.id}', 'appointments', event)" class="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer group">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-lg bg-emerald-50 text-[#029C6B] flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  </span>
                  <span>Choose appointments</span>
                </div>
                <span id="dropbox-check-${req.id}-appointments" class="w-5 h-5 rounded-md border border-slate-300 bg-white flex items-center justify-center shrink-0">
                </span>
              </button>

              <!-- Drop Box Actions -->
              <div class="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between gap-2 px-1">
                <button type="button" onclick="chooseWhatToShare('${req.id}')" class="text-[11px] font-semibold text-slate-500 hover:text-[#029C6B] transition-colors cursor-pointer">
                  Granular details →
                </button>
                <button type="button" onclick="confirmDropboxShare('${req.id}')" class="px-4 py-1.5 rounded-full bg-[#029C6B] hover:bg-[#02855b] text-white font-bold text-xs shadow-2xs transition-all cursor-pointer">
                  Share Chosen
                </button>
              </div>
            </div>
          </div>

          <button type="button" onclick="denyRequestFromScreen('${req.id}')" class="text-xs sm:text-sm font-bold text-slate-900 hover:text-rose-600 transition-colors cursor-pointer">
            Deny
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// Drop box state and functions
const dropboxSelections = {};

function initDropboxSelections(reqId) {
  if (!dropboxSelections[reqId]) {
    dropboxSelections[reqId] = {
      labReports: true,
      prescriptions: true,
      documents: false,
      appointments: false
    };
  }
}

function toggleShareDropbox(reqId, event) {
  if (event) event.stopPropagation();
  initDropboxSelections(reqId);

  // Close any other open drop boxes
  document.querySelectorAll("[id^='share-dropbox-menu-']").forEach(menu => {
    if (menu.id !== `share-dropbox-menu-${reqId}`) {
      menu.classList.add("hidden");
    }
  });
  document.querySelectorAll("[id^='share-dropbox-chevron-']").forEach(chev => {
    if (chev.id !== `share-dropbox-chevron-${reqId}`) {
      chev.classList.remove("rotate-180");
    }
  });

  const menu = document.getElementById(`share-dropbox-menu-${reqId}`);
  const chevron = document.getElementById(`share-dropbox-chevron-${reqId}`);
  if (menu) {
    const isHidden = menu.classList.toggle("hidden");
    if (chevron) {
      if (isHidden) {
        chevron.classList.remove("rotate-180");
      } else {
        chevron.classList.add("rotate-180");
      }
    }
  }
}

function toggleCategoryInDropbox(reqId, catKey, event) {
  if (event) event.stopPropagation();
  initDropboxSelections(reqId);

  dropboxSelections[reqId][catKey] = !dropboxSelections[reqId][catKey];
  const isSelected = dropboxSelections[reqId][catKey];

  const checkBadge = document.getElementById(`dropbox-check-${reqId}-${catKey}`);
  if (checkBadge) {
    if (isSelected) {
      checkBadge.className = "w-5 h-5 rounded-md bg-[#029C6B] text-white flex items-center justify-center shrink-0";
      checkBadge.innerHTML = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`;
    } else {
      checkBadge.className = "w-5 h-5 rounded-md border border-slate-300 bg-white flex items-center justify-center shrink-0";
      checkBadge.innerHTML = "";
    }
  }

  const catNames = {
    labReports: "Lab reports",
    prescriptions: "Prescriptions",
    documents: "Documents",
    appointments: "Appointments"
  };
  showToast(`${isSelected ? 'Selected' : 'Deselected'} "${catNames[catKey] || catKey}"`);
}

function confirmDropboxShare(reqId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const req = (rd.pendingAccessRequests || []).find(r => r.id === reqId);
  if (!req) return;

  initDropboxSelections(reqId);
  const sel = dropboxSelections[reqId];

  // Close drop box
  const menu = document.getElementById(`share-dropbox-menu-${reqId}`);
  if (menu) menu.classList.add("hidden");
  const chevron = document.getElementById(`share-dropbox-chevron-${reqId}`);
  if (chevron) chevron.classList.remove("rotate-180");

  // Determine records count
  let count = 0;
  if (sel.labReports) count += 2;
  if (sel.prescriptions) count += 1;
  if (sel.documents) count += 1;
  if (sel.appointments) count += 1;
  if (count === 0) count = 4;

  navigateTo("how-long", {
    reqId: req.id,
    authorityName: req.name || "Dr. Amit Sharma",
    authorityRole: req.role,
    iconType: req.iconType === "clinic" ? "hospital" : "doctor",
    categoriesSummary: `${count} records`,
    selectedCategories: sel
  });
}

// Global click listener to close drop box on outside click
document.addEventListener("click", (e) => {
  if (!e.target.closest("[id^='share-dropbox-container-']")) {
    document.querySelectorAll("[id^='share-dropbox-menu-']").forEach(menu => {
      menu.classList.add("hidden");
    });
    document.querySelectorAll("[id^='share-dropbox-chevron-']").forEach(chev => {
      chev.classList.remove("rotate-180");
    });
  }
});

function approveRequestFromScreen(reqId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const req = (rd.pendingAccessRequests || []).find(r => r.id === reqId);
  if (!req) return;

  navigateTo("how-long", {
    reqId: req.id,
    authorityName: req.name,
    authorityRole: req.role,
    iconType: req.iconType === "clinic" ? "hospital" : "doctor",
    categoriesSummary: "4 records",
    selectedCategories: {
      labReports: true,
      prescriptions: true,
      documents: false,
      appointments: false
    }
  });
}

function denyRequestFromScreen(reqId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const idx = (rd.pendingAccessRequests || []).findIndex(r => r.id === reqId);
  if (idx !== -1) {
    const req = rd.pendingAccessRequests.splice(idx, 1)[0];
    renderAccessRequestsScreen();
    showToast(`Declined request from ${req.name}.`);

    if (rd.pendingAccessRequests.length === 0) {
      setTimeout(() => navigateTo("access"), 800);
    }
  }
}

function chooseWhatToShare(reqId) {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const req = (rd.pendingAccessRequests || []).find(r => r.id === reqId);
  if (!req) return;

  let entity = (rd.accessEntities || []).find(e => e.name === req.name);
  if (!entity) {
    entity = {
      id: "access-" + Date.now(),
      name: req.name,
      role: req.role,
      scope: "Only what I choose",
      expiry: "Expires in 30 days",
      isExpiringSoon: false,
      iconType: req.iconType === "clinic" ? "hospital" : "doctor",
      accessSince: "Today",
      accessMode: "granular",
      duration: "30 days",
      categories: {
        documents: { name: "Documents", state: "checked", count: "5 documents" },
        labReports: { name: "Lab Reports", state: "partial", count: "2 of 4 reports" },
        prescriptions: { name: "Prescriptions", state: "checked", count: "All prescriptions" },
        appointments: { name: "Appointments", state: "checked", count: "All appointments" },
        clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Vitals & diagnoses only" }
      }
    };
    rd.accessEntities.push(entity);
  }

  const idx = rd.pendingAccessRequests.findIndex(r => r.id === reqId);
  if (idx !== -1) {
    rd.pendingAccessRequests.splice(idx, 1);
  }

  navigateTo("manage-access", entity.id);
  showToast(`Configure granular sharing for ${req.name}.`);
}

/**
 * =========================================================
 * 18. "For How Long" Access Duration Screen (VIEW 15)
 * Exact Match to media_1795446290880_64425ddf.png
 * =========================================================
 */
let howLongState = {
  reqId: null,
  authorityName: "Dr. Amit Sharma",
  authorityRole: "Cardiologist • City Heart Institute",
  iconType: "doctor",
  categoriesSummary: "4 records",
  selectedCategories: {
    labReports: true,
    prescriptions: true,
    documents: true,
    appointments: true
  },
  duration: "30 days",
  allowDownload: false,
  calculatedUntil: "23 November 2026"
};

function renderHowLongScreen(context) {
  if (context && typeof context === "object") {
    if (context.authorityName) howLongState.authorityName = context.authorityName;
    if (context.reqId) howLongState.reqId = context.reqId;
    if (context.authorityRole) howLongState.authorityRole = context.authorityRole;
    if (context.iconType) howLongState.iconType = context.iconType;
    if (context.categoriesSummary) howLongState.categoriesSummary = context.categoriesSummary;
    if (context.selectedCategories) howLongState.selectedCategories = context.selectedCategories;
  } else if (!howLongState.authorityName) {
    howLongState.authorityName = "Dr. Amit Sharma";
    howLongState.categoriesSummary = "4 records";
  }

  // Update Authority Name in heading subtitle
  const authorityNameEl = document.getElementById("howlong-authority-name");
  if (authorityNameEl) authorityNameEl.textContent = howLongState.authorityName;

  // Update Summary Box
  const whoEl = document.getElementById("howlong-summary-who");
  if (whoEl) whoEl.textContent = howLongState.authorityName;

  const canSeeEl = document.getElementById("howlong-summary-cansee");
  if (canSeeEl) canSeeEl.textContent = howLongState.categoriesSummary || "4 records";

  // Re-apply duration and until
  setHowLongDuration(howLongState.duration || "30 days", true);

  // Re-apply download toggle state
  updateHowLongDownloadUI();
}

function setHowLongDuration(dur, silent = false) {
  howLongState.duration = dur;

  // Update pill styles
  const pillMap = {
    "7 days": "howlong-pill-7d",
    "30 days": "howlong-pill-30d",
    "90 days": "howlong-pill-90d",
    "No expiry": "howlong-pill-noexpiry"
  };

  Object.entries(pillMap).forEach(([k, id]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    if (k === dur) {
      btn.className = "py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer text-center bg-[#029C6B] hover:bg-[#02855b] text-white shadow-2xs";
    } else {
      btn.className = "py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer text-center bg-slate-100 hover:bg-slate-200 text-slate-700";
    }
  });

  // Calculate Until string
  // Exactly matches the screenshot "23 November 2026" for 30 days
  let untilStr = "23 November 2026";
  if (dur === "7 days") {
    untilStr = "30 November 2026";
  } else if (dur === "30 days") {
    untilStr = "23 November 2026"; // Exact match to media_1795446290880_64425ddf.png
  } else if (dur === "90 days") {
    untilStr = "21 February 2027";
  } else if (dur === "No expiry") {
    untilStr = "No expiry";
  }

  howLongState.calculatedUntil = untilStr;
  const untilEl = document.getElementById("howlong-summary-until");
  if (untilEl) untilEl.textContent = untilStr;

  if (!silent) {
    showToast(`Access duration set to ${dur}`);
  }
}

function toggleHowLongDownload() {
  howLongState.allowDownload = !howLongState.allowDownload;
  updateHowLongDownloadUI();
  showToast(howLongState.allowDownload ? "Allow download enabled" : "Allow download disabled");
}

function updateHowLongDownloadUI() {
  const toggleBtn = document.getElementById("howlong-download-toggle");
  const knob = document.getElementById("howlong-download-knob");
  if (!toggleBtn || !knob) return;

  if (howLongState.allowDownload) {
    toggleBtn.className = "w-12 h-6.5 rounded-full bg-[#029C6B] relative transition-colors duration-200 ease-in-out cursor-pointer p-0.5 flex items-center focus:outline-hidden";
    toggleBtn.setAttribute("aria-checked", "true");
    knob.className = "w-5.5 h-5.5 rounded-full bg-white shadow-xs transition-transform duration-200 ease-in-out translate-x-5.5";
  } else {
    toggleBtn.className = "w-12 h-6.5 rounded-full bg-slate-300 relative transition-colors duration-200 ease-in-out cursor-pointer p-0.5 flex items-center focus:outline-hidden";
    toggleBtn.setAttribute("aria-checked", "false");
    knob.className = "w-5.5 h-5.5 rounded-full bg-white shadow-xs transition-transform duration-200 ease-in-out translate-x-0";
  }
}

function handleHowLongBack() {
  navigateTo("requests");
}

function submitHowLongAccess() {
  const rd = prevntivData.recordsDashboard;
  if (!rd) return;

  const authorityName = howLongState.authorityName || "Dr. Amit Sharma";
  const duration = howLongState.duration || "30 days";
  const until = howLongState.calculatedUntil || "23 November 2026";
  const sel = howLongState.selectedCategories || { labReports: true, prescriptions: true, documents: true, appointments: true };

  // Check if entity already exists in accessEntities
  let existing = (rd.accessEntities || []).find(e => e.name === authorityName);
  if (!existing) {
    const newId = "access-" + Date.now();
    existing = {
      id: newId,
      name: authorityName,
      role: howLongState.authorityRole || "Healthcare Provider",
      scope: howLongState.categoriesSummary || "4 records",
      expiry: duration === "No expiry" ? "No expiry" : `Expires ${until}`,
      isExpiringSoon: duration === "7 days",
      iconType: howLongState.iconType || "doctor",
      accessSince: "Today",
      accessMode: "granular",
      duration: duration,
      allowDownload: howLongState.allowDownload,
      categories: {
        documents: { name: "Documents", state: sel.documents ? "checked" : "unchecked", count: sel.documents ? "All documents" : "0 documents" },
        labReports: { name: "Lab Reports", state: sel.labReports ? "checked" : "unchecked", count: sel.labReports ? "All reports" : "0 reports" },
        prescriptions: { name: "Prescriptions", state: sel.prescriptions ? "checked" : "unchecked", count: sel.prescriptions ? "All prescriptions" : "0 prescriptions" },
        appointments: { name: "Appointments", state: sel.appointments ? "checked" : "unchecked", count: sel.appointments ? "All appointments" : "None" },
        clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Vitals & diagnoses only" }
      }
    };
    rd.accessEntities.push(existing);
  } else {
    existing.expiry = duration === "No expiry" ? "No expiry" : `Expires ${until}`;
    existing.duration = duration;
    existing.allowDownload = howLongState.allowDownload;
    existing.scope = howLongState.categoriesSummary || existing.scope;
  }

  // Remove from pendingAccessRequests if it matches
  if (howLongState.reqId) {
    const idx = (rd.pendingAccessRequests || []).findIndex(r => r.id === howLongState.reqId);
    if (idx !== -1) {
      rd.pendingAccessRequests.splice(idx, 1);
    }
  } else {
    const idx = (rd.pendingAccessRequests || []).findIndex(r => r.name === authorityName);
    if (idx !== -1) {
      rd.pendingAccessRequests.splice(idx, 1);
    }
  }

  showToast(`Access granted for ${authorityName} (${duration}).`);
  navigateTo("access");
}

window.renderAccessRequestsScreen = renderAccessRequestsScreen;
window.approveRequestFromScreen = approveRequestFromScreen;
window.denyRequestFromScreen = denyRequestFromScreen;
window.chooseWhatToShare = chooseWhatToShare;
window.toggleShareDropbox = toggleShareDropbox;
window.toggleCategoryInDropbox = toggleCategoryInDropbox;
window.confirmDropboxShare = confirmDropboxShare;

window.renderHowLongScreen = renderHowLongScreen;
window.setHowLongDuration = setHowLongDuration;
window.toggleHowLongDownload = toggleHowLongDownload;
window.handleHowLongBack = handleHowLongBack;
window.submitHowLongAccess = submitHowLongAccess;

/**
 * =========================================================
 * 19. ACCESS LOG SCREEN INTERACTIVITY & AUDIT TRAIL (VIEW 16)
 * Exact match to media_1795446414444_08ac3b2b.png
 * =========================================================
 */
const prevntivAccessLogs = [
  {
    id: "log-1",
    group: "TODAY",
    category: "viewed",
    entityName: "Dr. Amit Sharma",
    actionTitle: "Dr. Amit Sharma viewed Blood_Test_Results_Q2.pdf",
    metaText: "Today, 10:42 AM · Blood_Test_Results_Q2.pdf",
    iconType: "viewed"
  },
  {
    id: "log-2",
    group: "TODAY",
    category: "viewed",
    entityName: "Dr. Rohan Verma",
    actionTitle: "Dr. Rohan Verma viewed Spine_MRI_Report.pdf",
    metaText: "Today, 09:15 AM · Spine_MRI_Report.pdf",
    iconType: "viewed"
  },
  {
    id: "log-3",
    group: "YESTERDAY",
    category: "viewed",
    entityName: "Metro General Hospital",
    actionTitle: "Metro General Hospital viewed Discharge_Summary.pdf",
    metaText: "Yesterday, 3:00 PM · Discharge_Summary.pdf",
    iconType: "viewed"
  },
  {
    id: "log-4",
    group: "YESTERDAY",
    category: "downloaded",
    entityName: "Dr. Amit Sharma",
    actionTitle: "Dr. Amit Sharma downloaded Complete_Blood_Count.pdf",
    metaText: "Yesterday, 11:20 AM · Complete_Blood_Count.pdf",
    iconType: "downloaded"
  },
  {
    id: "log-5",
    group: "12 JUNE 2026",
    category: "changes",
    entityName: "Metro General Hospital",
    actionTitle: "You gave access to Metro General Hospital",
    metaText: "12 June 2026, 04:30 PM · Full Medical Profile",
    iconType: "gave_access"
  },
  {
    id: "log-6",
    group: "12 JUNE 2026",
    category: "changes",
    entityName: "Apollo Diagnostics",
    actionTitle: "You revoked access from Apollo Diagnostics",
    metaText: "12 June 2026, 11:00 AM · Lab Reports & Prescriptions",
    iconType: "revoked_access"
  }
];

let currentAccessLogFilter = "all";
let currentAccessLogEntityFilter = null;

function renderAccessLogScreen(entityIdOrFilter = null) {
  if (entityIdOrFilter && typeof entityIdOrFilter === "string") {
    if (["all", "viewed", "downloaded", "changes"].includes(entityIdOrFilter)) {
      currentAccessLogFilter = entityIdOrFilter;
      currentAccessLogEntityFilter = null;
    } else {
      // It's an entityId
      const rd = prevntivData.recordsDashboard;
      const entity = rd?.accessEntities?.find(e => e.id === entityIdOrFilter);
      if (entity) {
        currentAccessLogEntityFilter = entity.name;
        showToast(`Showing access logs for ${entity.name}`);
      }
    }
  }

  // Update Tab active styling
  ["all", "viewed", "downloaded", "changes"].forEach(tab => {
    const tabEl = document.getElementById(`access-log-tab-${tab}`);
    if (!tabEl) return;
    if (tab === currentAccessLogFilter) {
      tabEl.className = "pb-3 text-[#029C6B] border-b-2 border-[#029C6B] transition-all cursor-pointer font-bold";
    } else {
      tabEl.className = "pb-3 text-slate-500 hover:text-slate-800 border-b-2 border-transparent transition-all cursor-pointer font-bold";
    }
  });

  const container = document.getElementById("access-log-items-container");
  if (!container) return;

  // Filter logs
  let filtered = prevntivAccessLogs;
  if (currentAccessLogFilter !== "all") {
    filtered = filtered.filter(l => l.category === currentAccessLogFilter);
  }
  if (currentAccessLogEntityFilter) {
    filtered = filtered.filter(l => l.entityName === currentAccessLogEntityFilter || l.actionTitle.includes(currentAccessLogEntityFilter));
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="py-12 text-center text-slate-400">
        <div class="w-12 h-12 mx-auto rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mb-3">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
        </div>
        <p class="text-sm font-bold text-slate-700">No logs found</p>
        <p class="text-xs text-slate-400 mt-1">There are no access events matching the selected filter.</p>
        <button type="button" onclick="filterAccessLog('all')" class="mt-4 px-4 py-2 rounded-full border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
          Show All Events
        </button>
      </div>
    `;
    return;
  }

  // Group by chronological section: TODAY, YESTERDAY, 12 JUNE 2026
  const groups = {};
  filtered.forEach(log => {
    if (!groups[log.group]) groups[log.group] = [];
    groups[log.group].push(log);
  });

  const groupKeys = Object.keys(groups);

  container.innerHTML = groupKeys.map((grpKey, idx) => {
    const items = groups[grpKey];
    const isFirst = idx === 0;
    const dividerHtml = isFirst ? "" : `<div class="border-t border-slate-100 my-6"></div>`;

    const itemsHtml = items.map(item => {
      let iconMarkup = "";
      if (item.iconType === "viewed") {
        // Eye icon in mint green badge
        iconMarkup = `
          <div class="w-10 h-10 rounded-full bg-[#EBF8F2] text-[#029C6B] flex items-center justify-center shrink-0">
            <svg class="w-5 h-5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
          </div>
        `;
      } else if (item.iconType === "downloaded") {
        // Download arrow icon in mint green badge
        iconMarkup = `
          <div class="w-10 h-10 rounded-full bg-[#EBF8F2] text-[#029C6B] flex items-center justify-center shrink-0">
            <svg class="w-5 h-5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 10.5l4.5 4.5m0 0l4.5-4.5M12 3v12"/>
            </svg>
          </div>
        `;
      } else if (item.iconType === "gave_access") {
        // User plus icon in mint green badge
        iconMarkup = `
          <div class="w-10 h-10 rounded-full bg-[#EBF8F2] text-[#029C6B] flex items-center justify-center shrink-0">
            <svg class="w-5 h-5 text-[#029C6B]" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7.5v6m3-3h-6m-1.5-3.75a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM3.75 20.25a7.5 7.5 0 0115 0"/>
            </svg>
          </div>
        `;
      } else if (item.iconType === "revoked_access") {
        // Red slash circle in soft rose badge
        iconMarkup = `
          <div class="w-10 h-10 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5 text-rose-500" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M4.93 4.93l14.14 14.14"/>
            </svg>
          </div>
        `;
      }

      return `
        <div class="flex items-start gap-3.5 py-1.5 group">
          ${iconMarkup}
          <div class="min-w-0 flex-1">
            <h3 class="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#029C6B] transition-colors leading-snug">
              ${item.actionTitle}
            </h3>
            <p class="text-[11px] sm:text-xs text-slate-400 mt-0.5 font-normal">
              ${item.metaText}
            </p>
          </div>
        </div>
      `;
    }).join(`<div class="h-3"></div>`);

    return `
      ${dividerHtml}
      <div>
        <h2 class="text-[11px] font-bold tracking-wider text-slate-500 uppercase mb-4">
          ${grpKey}
        </h2>
        <div class="space-y-1">
          ${itemsHtml}
        </div>
      </div>
    `;
  }).join("");
}

function filterAccessLog(filterType) {
  currentAccessLogFilter = filterType;
  currentAccessLogEntityFilter = null;
  renderAccessLogScreen();
  showToast(`Filtered access log: ${filterType.charAt(0).toUpperCase() + filterType.slice(1)}`);
}

function openAuthorityAccessLog(entityId) {
  const rd = prevntivData.recordsDashboard;
  const entity = rd?.accessEntities?.find(e => e.id === entityId);
  currentAccessLogFilter = "all";
  currentAccessLogEntityFilter = entity ? entity.name : null;
  navigateTo("access-log", entityId);
}

function exportAccessLog() {
  showToast("Downloading Prevntiv Access Audit Log (CSV)...");
  
  const csvRows = [
    ["Timestamp", "Group", "Category", "Authority / Target", "Event Description", "File / Scope"]
  ];
  prevntivAccessLogs.forEach(l => {
    csvRows.push([
      l.metaText.split("·")[0].trim(),
      l.group,
      l.category,
      l.entityName,
      l.actionTitle,
      (l.metaText.split("·")[1] || "").trim()
    ]);
  });

  const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.map(cell => `"${cell}"`).join(",")).join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `prevntiv_access_audit_log_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    showToast("Access log exported successfully.");
  }, 400);
}

window.renderAccessLogScreen = renderAccessLogScreen;
window.filterAccessLog = filterAccessLog;
window.openAuthorityAccessLog = openAuthorityAccessLog;
window.exportAccessLog = exportAccessLog;

/**
 * Preferences modal: persist unit and notification choices in this browser.
 */
(function initPreferences() {
  const KEY = "prevntiv:patient.prefs";
  const unit = document.getElementById("pref-temp-unit");
  const alerts = document.getElementById("pref-vital-alerts");
  const digest = document.getElementById("pref-si-digest");
  const save = document.getElementById("pref-save");
  if (!unit || !save) return;
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null");
    if (p) { unit.value = p.unit; alerts.checked = p.alerts; digest.checked = p.digest; }
  } catch (e) { /* ignore unreadable preferences */ }
  save.addEventListener("click", () => {
    try { localStorage.setItem(KEY, JSON.stringify({ unit: unit.value, alerts: alerts.checked, digest: digest.checked })); } catch (e) { /* private mode */ }
    showToast("Preferences saved on this device.");
  });
})();
