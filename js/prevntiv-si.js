/**
 * Prevntiv SI - Precision Clinical Intelligence Layer
 * Synthesizes patient context, longitudinal trends, and physiological vitals
 */

class PrevntivSI {
  constructor() {
    this.isSpeaking = false;
    this.speechUtterance = null;
    this.isDrawerOpen = false;
    this.chatHistory = [];
    this.init();
  }

  init() {
    this.renderOnScreenSummary();
    this.bindEvents();
    this.setupSpeech();
  }

  /**
   * Generates deep clinical narrative based on current live state
   */
  generateContextualSummary() {
    const isHrv = window.location.hash === "#hrv" || window.location.hash === "#heartrate";
    const isTemp = window.location.hash === "#temperature" || window.location.hash === "#temp";
    const isAppointments = window.location.hash === "#appointments" || window.location.hash === "#appointment";
    const isBilling = window.location.hash === "#billing";
    const isActivity = window.location.hash === "#activity" || window.location.hash === "#activitylevel";
    const isChat = window.location.hash === "#chat";
    const isRecords = window.location.hash === "#records" || window.location.hash === "#documents";
    const isUpload = window.location.hash === "#upload" || window.location.hash === "#upload-document";

    if (isUpload && prevntivData.recordsDashboard) {
      const rd = prevntivData.recordsDashboard;
      const stagedCount = rd.stagedUploads?.length || 1;
      return {
        patientHeadline: `Priya Sharma · Upload a Document · Secure Health Vault`,
        overallStatus: `Secure document staging portal: ${stagedCount} file ready to upload into encrypted AES-256 cloud health storage. Current storage capacity is ${rd.storage.usedMB} MB used out of ${rd.storage.totalMB} MB (${rd.storage.percentageText}).`,
        vitalsNarrative: `Staged file: Blood_Test_Results_Q2.pdf (2.4 MB · Ready to stage). Supported formats include PDF, DOC, JPEG, and PNG up to 10MB each. ABDM digital consent verification active.`,
        trajectoryNarrative: `In Step 1, verify staged files and remove any unwanted files using the Delete button. In Step 2, assign clinical categories and configure sharing permissions for attending physicians.`,
        actionablePriority: `Vault Integrity: All uploaded files are scanned for malware and encrypted with patient-held keys before being added to your longitudinal records.`,
        pillars: [
          {
            label: "File Staging",
            badge: `${stagedCount} File Ready`,
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Blood_Test_Results_Q2.pdf staged for encryption and storage validation."
          },
          {
            label: "Vault Capacity",
            badge: `${rd.storage.usedMB} MB / ${rd.storage.totalMB} MB`,
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "457.2 MB available for additional diagnostic reports, scans, and clinical summaries."
          },
          {
            label: "Privacy & Consent",
            badge: "ABDM & HIPAA Compliant",
            color: "text-blue-800 bg-blue-50 border-blue-200",
            desc: "Granular physician access controls configurable in Step 2."
          }
        ]
      };
    }

    if (isRecords && prevntivData.recordsDashboard) {
      const rd = prevntivData.recordsDashboard;
      const totalDocs = rd.documents.length;
      const sharedDocs = rd.documents.filter(d => !d.isPrivate).length;
      const privateDocs = rd.documents.filter(d => d.isPrivate).length;
      return {
        patientHeadline: `Priya Sharma · My Documents & Health Vault · ${totalDocs} Encrypted Records`,
        overallStatus: `Secure patient records vault summary: ${totalDocs} clinical documents managed with ${rd.storage.usedMB} MB of ${rd.storage.totalMB} MB quota used (${rd.storage.percentageText}). ${sharedDocs} documents are securely shared with authorized clinical physicians (Dr. Amit Sharma, Dr. Aditi Sharma, Dr. Sarah Chen, and City Hospital Team), and ${privateDocs} remain private to the patient.`,
        vitalsNarrative: `Recent clinical files include Discharge_Clinical_Summary.pdf (Cardiology, Finalized on 26 June 2026), Blood_Test_Results_Q2.pdf (Reviewed CBC from Dr. Lal PathLabs), and active Star Health Premier Gold insurance documentation.`,
        trajectoryNarrative: `Full clinical records are categorized across Insurance, Lab Results, Discharge Summaries, Prescriptions, and Vaccination. ABDM and HIPAA-compliant AES-256 cloud encryption safeguards all medical documents.`,
        actionablePriority: `Data Privacy Note: Your COVID vaccination record and Star Health Insurance card are marked Private. In accordance with your request, the 3-dots kebab menu has been replaced with a direct Delete action on each document.`,
        pillars: [
          {
            label: "Storage Quota",
            badge: `${rd.storage.usedMB} MB / ${rd.storage.totalMB} MB (${rd.storage.percentageText})`,
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Encrypted cloud health vault capacity with 457.2 MB available for future imaging and lab reports."
          },
          {
            label: "Access Permissions",
            badge: `${sharedDocs} Shared · ${privateDocs} Private`,
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "Strict role-based access controls active. Only verified attending physicians can view shared records."
          },
          {
            label: "Latest Document",
            badge: "Discharge Clinical Summary",
            color: "text-blue-800 bg-blue-50 border-blue-200",
            desc: "Finalized on 26 June 2026 by Dr. Amit Sharma (Cardiology) with stable clinical status."
          }
        ]
      };
    }

    if (isChat && prevntivData.chatDashboard) {
      const cd = prevntivData.chatDashboard;
      const activeDoc = cd.doctors.find(d => d.id === cd.activeDoctorId) || cd.doctors[0];
      return {
        patientHeadline: `Priya Sharma · Clinical Consultation Chat · ${activeDoc.name} (${activeDoc.specialty})`,
        overallStatus: `Active clinical messaging session with ${activeDoc.name}. Teleconsultation status is ${activeDoc.status} with 1 active session in progress. Recent discussion centered on medication tolerance and monitoring for transient fatigue.`,
        vitalsNarrative: `Pre-consultation telemetry (BP 118/75 mmHg, HR 72 bpm, SpO2 99%, Temp 98.6°F, 482 kcal burn) has been synchronized with ${activeDoc.name}'s clinical station. Dr. Sharma has ordered routine verification via standard CBC and Thyroid panel requisitions.`,
        trajectoryNarrative: `Care plan active: Next follow-up is scheduled for ${activeDoc.carePlan?.nextAppointment?.date} at ${activeDoc.carePlan?.nextAppointment?.time} (${activeDoc.carePlan?.nextAppointment?.title}). Current active medications (Rosuvastatin 10mg, Metformin 500mg) are being tolerated well.`,
        actionablePriority: `Clinical Guidance: Complete the CBC and Thyroid panel requisitions at Metropolis or your designated laboratory portal before next week's review.`,
        pillars: [
          {
            label: "Active Consultation",
            badge: `${activeDoc.name} · ${activeDoc.specialty}`,
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Cardiology teleconsultation active with secure encrypted messaging and video capability."
          },
          {
            label: "Laboratory Orders",
            badge: "CBC & Thyroid Panel",
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "Requisitions dispatched to portal to verify metabolic baseline and eliminate drug-induced fatigue."
          },
          {
            label: "Next Clinical Milestone",
            badge: `${activeDoc.carePlan?.nextAppointment?.date || 'Nov 15, 2024'}`,
            color: "text-blue-800 bg-blue-50 border-blue-200",
            desc: "Blood work follow-up consultation confirmed for 10:00 AM."
          }
        ]
      };
    }

    if (isActivity && prevntivData.activityDashboard) {
      const act = prevntivData.activityDashboard;
      return {
        patientHeadline: `Ray · Activity Level Details · ${act.dateRange}`,
        overallStatus: `Active caloric expenditure and physical metabolic conditioning are optimal. Daily energy burn averages ${act.stats.avgCalories.value} ${act.stats.avgCalories.unit} (${act.stats.avgCalories.status}), achieving ${act.goals.percentage}% of your daily 500 kcal baseline target.`,
        vitalsNarrative: `Hourly telemetry reveals consistent diurnal movement with morning activation (180 kcal at 06:00 AM, 470 kcal at 10:00 AM) and an evening peak burn of ${act.stats.highest.value} kcal at 06:00 PM. Rest day baseline nadir of ${act.stats.lowest.value} kcal recorded on 13 Aug at 10:00 AM.`,
        trajectoryNarrative: `Past 7-Day Activity Intensity breakdown shows 48% Active (400–600 kcal), 22% High Activity (>600 kcal), 24% Moderate, and only 6% Low sedentary duration. Movement metrics confirm ${act.goals.steps} steps, ${act.goals.distance} distance, and ${act.goals.activeTime} active time today.`,
        actionablePriority: `Clinical Guidance: Short post-meal brisk walks (15–20 min) sustain healthy glycemic absorption and support restorative REM sleep cycles. Keep maintaining your daily 500 kcal target.`,
        pillars: [
          {
            label: "Daily Energy Expenditure",
            badge: `${act.stats.avgCalories.value} kcal Avg`,
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Consistent 482 kcal burn matches AHA daily cardioprotective expenditure guidelines."
          },
          {
            label: "Daily Target Progress",
            badge: `${act.goals.percentage}% Achieved`,
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: `${act.goals.currentCalories} / ${act.goals.targetCalories} kcal completed with ${act.goals.steps} steps and ${act.goals.distance} covered.`
          },
          {
            label: "Intensity Profile",
            badge: "70% Active & High",
            color: "text-blue-800 bg-blue-50 border-blue-200",
            desc: "High (22%) and Active (48%) time allocations optimize aerobic fitness and insulin sensitivity."
          }
        ]
      };
    }

    if (isBilling && prevntivData.billingDashboard) {
      const bd = prevntivData.billingDashboard;
      return {
        patientHeadline: `Priya Sharma · Billing & Health Summary · 26 June 2026`,
        overallStatus: `Financial & clinical synthesis: Total outstanding balance is ${bd.billing.formattedBalance}. Consultation fee with Dr. Sharma (Rs. 1,200) was successfully paid, while the Metropolis diagnostic lab panel (Rs. 3,300) remains unpaid.`,
        vitalsNarrative: `Upcoming cardiology appointment with Dr. Ananya Sharma is confirmed for 26 June at 10:30 AM. Recent Complete Blood Count test is Normal; Lipid Profile is flagged for review due to borderline LDL (138 mg/dL).`,
        trajectoryNarrative: `Active conditions include Hypertension and Vitamin D Deficiency, both actively managed. Patient Penicillin allergy is documented and flagged across all billing and prescription channels.`,
        actionablePriority: `Action Item: Settle the pending Metropolis lab payment (Rs. 3,300) via UPI or Card to clear all outstanding patient balances prior to your next consultation.`,
        pillars: [
          {
            label: "Outstanding Balance",
            badge: bd.billing.formattedBalance,
            color: "text-amber-800 bg-amber-50 border-amber-200",
            desc: "Rs. 3,300 unpaid for Metropolis lab diagnostic test; Rs. 1,200 paid for Dr. Sharma consultation."
          },
          {
            label: "Confirmed Cardiology",
            badge: "26 Jun · 10:30 AM",
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Dr. Ananya Sharma consultation confirmed. Health profile is up to date."
          },
          {
            label: "Diagnostic Alert",
            badge: "Lipid Profile Review",
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "CBC is normal; Lipid profile indicates mild hyperlipidemia for clinical evaluation."
          }
        ]
      };
    }

    if (isAppointments && prevntivData.appointmentsDashboard) {
      const aptData = prevntivData.appointmentsDashboard;
      return {
        patientHeadline: `Ray · Consultations & Appointments Overview · 26 June 2026`,
        overallStatus: `You have 2 scheduled consultations: an upcoming Cardiology Video follow-up with Dr. Sarah Chen (Today at 10:30 AM) and an In-Person Dermatology visit with Dr. Amit Patel (28 June). Past prescription refill was successfully completed.`,
        vitalsNarrative: `Pre-consultation telemetry readiness check: Your core vitals (BP 118/75 mmHg, Resting HR 72 bpm, SpO2 98%, Body Temp 98.6°F) are fully synchronized and within optimal envelopes for Dr. Sarah Chen's Cardiology review.`,
        trajectoryNarrative: `Consultation adherence rate is 75% with 1 routine prescription refill fulfilled, 1 timely rescheduling, and 0 missed or unnotified cancellations.`,
        actionablePriority: `Next Step: Join the secure video room for Dr. Sarah Chen at 10:30 AM. Have your logged home blood pressure and nocturnal HRV telemetry ready for clinical discussion.`,
        pillars: [
          {
            label: "Cardiology Video",
            badge: "26 Jun · 10:30 AM",
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Dr. Sarah Chen routine follow-up. Core cardiovascular telemetry ready."
          },
          {
            label: "Dermatology In-Person",
            badge: "28 Jun · 02:15 PM",
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "Dr. Amit Patel skin rash consultation. Cancellation request is in queue."
          },
          {
            label: "Prescription Refill",
            badge: "Completed",
            color: "text-slate-700 bg-slate-50 border-slate-200",
            desc: "Dr. Emily Jones 90-day medication renewal approved on 15 June 2026."
          }
        ]
      };
    }

    if (isTemp && prevntivData.temperatureDashboard) {
      const td = prevntivData.temperatureDashboard;
      return {
        patientHeadline: `Ray · Body Temperature Details · ${td.selectedDate}`,
        overallStatus: `Core body temperature demonstrates healthy circadian thermoregulation. Average temperature is 98.9°F (${td.stats.average.status}), with 78% of readings residing comfortably within the optimal normothermic envelope.`,
        vitalsNarrative: `Circadian diurnal variation is intact with a standard nadir (96.5°F–96.8°F) observed in the early morning at 04:00 AM, and an expected exertion peak of 100.6°F recorded at 04:30 PM returning steadily to basal baseline.`,
        trajectoryNarrative: `7-Day continuous temperature telemetry displays high physiological stability without sustained pyrexia, fever spikes, or nocturnal hypothermia. Thermal equilibrium reflects strong autonomic regulation.`,
        actionablePriority: `Clinical Guidance: Maintain consistent sleep hygiene and hydration. Temperature curve confirms normal physiological response to daytime exertion.`,
        pillars: [
          {
            label: "Normothermic Baseline",
            badge: "98.9°F Average",
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "78% of readings in target range confirms healthy basal metabolic thermostat."
          },
          {
            label: "Circadian Rhythmicity",
            badge: "Intact Nadir",
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "Expected physiological drop to 96.8°F at 04 AM confirms normal restorative sleep."
          },
          {
            label: "Exertion Peak Recovery",
            badge: "100.6°F Peak",
            color: "text-amber-800 bg-amber-50 border-amber-200",
            desc: "Post-activity temperature elevation at 04:30 PM promptly normalized without persistent fever."
          }
        ]
      };
    }

    if (isHrv && prevntivData.hrvDashboard) {
      const hrv = prevntivData.hrvDashboard;
      return {
        patientHeadline: `Ray (RS) · Heart Rate Details · ${hrv.dateRange}`,
        overallStatus: `Heart Rate Variability & autonomic distribution are robust. Average resting heart rate is steady at 72 bpm (${hrv.stats.average.badge}), with 65% of recorded time residing in Zone 1 (Resting).`,
        vitalsNarrative: `Exercise recovery curve is optimal with a monitored peak of 128 bpm on June 24th returning swiftly to baseline within physiological limits. Basal resting pulse dip of 48 bpm was observed nocturnally on June 22nd, reflecting athletic vagal tone.`,
        trajectoryNarrative: `7-Day Heart Rate Trend shows superior cardiovascular elasticity across ${hrv.dateRange}. Zone analysis confirms healthy aerobic and fat-burn distribution without sustained tachycardic stress.`,
        actionablePriority: `Dr. Vivek Sharma's Note: Continue current cardiovascular routine. Heart rate variability looks stable. Keep monitoring post-workout peaks.`,
        pillars: [
          {
            label: "Resting Zone Stability",
            badge: "65% Optimal",
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
            desc: "Majority of telemetry in Zone 1 indicates low sympathetic stress and high parasympathetic tone."
          },
          {
            label: "Post-Workout Recovery",
            badge: "Normal Limits",
            color: "text-teal-700 bg-teal-50 border-teal-200",
            desc: "128 bpm exertion peak on June 24 recovered rapidly to 70 bpm baseline without arrhythmia."
          },
          {
            label: "Basal Cardiac Reserve",
            badge: "48 bpm Basal",
            color: "text-blue-800 bg-blue-50 border-blue-200",
            desc: "Healthy circadian deceleration during sleep verifying restorative myocardial rest."
          }
        ]
      };
    }

    const p = prevntivData.patient;
    const s = prevntivData.score;
    const v = prevntivData.vitals;
    const t = prevntivData.trends[prevntivData.trends.activeTimeframe];

    return {
      patientHeadline: `${p.name} (ID: ${p.id}) · ${p.age} · ${p.gender} · BMI ${p.bmi}`,
      overallStatus: `Overall Health Score is strong at ${s.current}/100, maintaining an optimal ${s.riskProfile} (${s.percentile}).`,
      vitalsNarrative: `Hemodynamic parameters are well-balanced with normotensive arterial pressure (${v.bloodPressure.value} ${v.bloodPressure.unit}) and steady resting cardiac frequency (${v.heartRate.value} ${v.heartRate.unit}). Core thermal homeostasis is ideal at ${v.temperature.value} ${v.temperature.unit}, while peripheral oxygen saturation (${v.spo2.value}%) indicates exceptional respiratory reserve.`,
      trajectoryNarrative: `The 6-Month Vitality Trend illustrates a resilient +25% compounding gain from January (${t.data[0].value}) to May (${s.current}), surpassing seasonal fluctuations in April. Prevntiv SI projects a June vitality benchmark of ${t.data[t.data.length - 1].value} under current health adherence.`,
      actionablePriority: `Primary preventive lever is Lifestyle Factors (${s.contributingFactors.find(f => f.id === 'lifestyle').percentage}%), where optimizing sleep continuity (+45 min) offers an immediate 13% scoring upside.`,
      pillars: [
        {
          label: "Cardiovascular Reserve",
          badge: "Optimal",
          color: "text-emerald-700 bg-emerald-50 border-emerald-200",
          desc: "118/75 mmHg & 72 bpm reflect healthy arterial compliance and low autonomic stress."
        },
        {
          label: "Vitality Trajectory",
          badge: "+10 pts in May",
          color: "text-teal-700 bg-teal-50 border-teal-200",
          desc: "Consistent monthly upward trend; high recovery index following April dip."
        },
        {
          label: "Preventive Focus",
          badge: "Lifestyle +13%",
          color: "text-amber-800 bg-amber-50 border-amber-200",
          desc: "Targeting 7.5 hrs sleep and progressive resistance will maximize June target projection."
        }
      ]
    };
  }

  /**
   * Renders the on-screen Prevntiv SI summary card
   */
  renderOnScreenSummary(animate = false) {
    const container = document.getElementById("prevntiv-si-summary-container");
    if (!container) return;

    const summary = this.generateContextualSummary();

    const html = `
      <div class="prevntiv-si-card p-4 sm:p-5 mb-6">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-100">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-tr from-[#029C6B] to-[#10B981] text-white shadow-sm">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
              </svg>
            </span>
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-extrabold tracking-wider text-[#029C6B] uppercase">Prevntiv SI</span>
                <span class="si-glow-badge text-[10.5px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1.5">
                  <span class="si-pulsing-dot"></span>
                  AI Clinical Synthesis
                </span>
              </div>
              <p class="text-xs text-slate-500 font-medium">Contextual health intelligence synthesized from on-screen vitals & trajectory</p>
            </div>
          </div>

          <div class="flex items-center gap-2 ml-auto">
            <button id="si-listen-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm" title="Listen to spoken audio summary">
              <svg id="si-audio-icon" class="w-3.5 h-3.5 text-[#029C6B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/>
              </svg>
              <span id="si-audio-label">Listen</span>
            </button>

            <button id="si-expand-copilot-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#029C6B] text-white hover:bg-[#017A53] transition-all shadow-sm">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
              </svg>
              <span>Ask SI Copilot</span>
            </button>

            <button id="si-toggle-card-btn" class="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-emerald-50 rounded-lg transition-all" title="Collapse / Expand Prevntiv SI summary">
              <svg id="si-toggle-icon" class="w-4 h-4 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/>
              </svg>
            </button>
          </div>
        </div>

        <div id="si-card-body" class="transition-all duration-300">
        <!-- Narrative Content -->
        <div class="mt-3.5 text-[13px] leading-relaxed text-slate-700">
          <p id="si-narrative-text" class="font-normal">
            <strong class="font-semibold text-slate-900">${summary.overallStatus}</strong>
            ${summary.vitalsNarrative}
            ${summary.trajectoryNarrative}
            <span class="text-slate-800 font-medium">${summary.actionablePriority}</span>
          </p>
        </div>

        <!-- Smart Pillars Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3.5 pt-3 border-t border-emerald-100/70">
          ${summary.pillars.map(p => `
            <div class="bg-white/80 backdrop-blur-sm p-2.5 rounded-xl border border-slate-200/80 hover:border-emerald-300 transition-all">
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-bold text-slate-800">${p.label}</span>
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-md border ${p.color}">${p.badge}</span>
              </div>
              <p class="text-[11.5px] text-slate-600 leading-snug">${p.desc}</p>
            </div>
          `).join('')}
        </div>

        <!-- Quick AI Context Prompts -->
        <div class="flex flex-wrap items-center gap-2 mt-3 pt-2 text-xs">
          <span class="text-slate-400 font-medium">Ask Prevntiv SI:</span>
          <button class="si-quick-chip px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-[#029C6B] hover:text-[#029C6B] transition-colors" data-prompt="Why did my vitality score jump to 85 in May?">
            ⚡ Why did May score spike?
          </button>
          <button class="si-quick-chip px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-[#029C6B] hover:text-[#029C6B] transition-colors" data-prompt="What does 118/75 mmHg mean for my long-term heart health?">
            ❤️ Analyze 118/75 BP
          </button>
          <button class="si-quick-chip px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-[#029C6B] hover:text-[#029C6B] transition-colors" data-prompt="How can I improve Lifestyle Factors from 75% to 88%?">
            🎯 Lifestyle Optimization Plan
          </button>
          <button class="si-quick-chip px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-[#029C6B] hover:text-[#029C6B] transition-colors" data-prompt="Explain the June Vitality Target projection of 88.">
            📈 June Forecast Analysis
          </button>
        </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Attach listeners
    document.getElementById("si-listen-btn")?.addEventListener("click", () => this.toggleSpeech());
    document.getElementById("si-expand-copilot-btn")?.addEventListener("click", () => this.openCopilotDrawer());
    document.getElementById("si-toggle-card-btn")?.addEventListener("click", () => {
      const body = document.getElementById("si-card-body");
      const icon = document.getElementById("si-toggle-icon");
      if (body) {
        body.classList.toggle("hidden");
        if (icon) icon.classList.toggle("rotate-180");
      }
    });

    document.querySelectorAll(".si-quick-chip").forEach(chip => {
      chip.addEventListener("click", (e) => {
        const prompt = e.currentTarget.getAttribute("data-prompt");
        this.openCopilotDrawer(prompt);
      });
    });
  }

  /**
   * Text-to-speech audio narration
   */
  setupSpeech() {
    if (!('speechSynthesis' in window)) {
      const btn = document.getElementById("si-listen-btn");
      if (btn) btn.style.display = "none";
    }
  }

  toggleSpeech() {
    if (!('speechSynthesis' in window)) {
      showToast("Speech synthesis is not supported on this browser.");
      return;
    }

    if (this.isSpeaking) {
      window.speechSynthesis.cancel();
      this.isSpeaking = false;
      this.updateSpeechUI(false);
      return;
    }

    const summary = this.generateContextualSummary();
    const textToSpeak = `Prevntiv S.I. Health Summary for Priya Sharma. ${summary.overallStatus} ${summary.vitalsNarrative} ${summary.trajectoryNarrative} ${summary.actionablePriority}`;

    this.speechUtterance = new SpeechSynthesisUtterance(textToSpeak);
    this.speechUtterance.rate = 1.0;
    this.speechUtterance.pitch = 1.0;

    // Select natural voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes("en") && (v.name.includes("Natural") || v.name.includes("Female") || v.name.includes("Google")));
    if (preferredVoice) this.speechUtterance.voice = preferredVoice;

    this.speechUtterance.onstart = () => {
      this.isSpeaking = true;
      this.updateSpeechUI(true);
      showToast("Prevntiv SI is narrating your clinical summary...");
    };

    this.speechUtterance.onend = () => {
      this.isSpeaking = false;
      this.updateSpeechUI(false);
    };

    this.speechUtterance.onerror = () => {
      this.isSpeaking = false;
      this.updateSpeechUI(false);
    };

    window.speechSynthesis.speak(this.speechUtterance);
  }

  updateSpeechUI(speaking) {
    const label = document.getElementById("si-audio-label");
    const icon = document.getElementById("si-audio-icon");
    if (label) label.textContent = speaking ? "Stop" : "Listen";
    if (icon) {
      if (speaking) {
        icon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />`;
      } else {
        icon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/>`;
      }
    }
  }

  /**
   * Prevntiv SI Copilot Drawer Management
   */
  openCopilotDrawer(initialPrompt = null) {
    const drawer = document.getElementById("prevntiv-si-drawer");
    const backdrop = document.getElementById("prevntiv-si-backdrop");
    if (!drawer) return;

    drawer.classList.remove("translate-x-full");
    backdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    this.isDrawerOpen = true;

    if (this.chatHistory.length === 0) {
      this.seedInitialMessages();
    }

    if (initialPrompt) {
      this.handleUserQuestion(initialPrompt);
    }
  }

  closeCopilotDrawer() {
    const drawer = document.getElementById("prevntiv-si-drawer");
    const backdrop = document.getElementById("prevntiv-si-backdrop");
    if (!drawer) return;

    drawer.classList.add("translate-x-full");
    backdrop.classList.add("hidden");
    document.body.style.overflow = "";
    this.isDrawerOpen = false;
  }

  seedInitialMessages() {
    const summary = this.generateContextualSummary();
    this.chatHistory = [
      {
        sender: "si",
        time: "Just now",
        text: `Hello Priya! I am **Prevntiv SI**, your clinical context copilot. I am actively monitoring your dashboard data:
- **Overall Health Score**: 85 (Low Risk Profile)
- **Vitals**: 118/75 mmHg · 72 bpm · 98.6°F · 99% SpO2
- **Vitality Trend**: +25% compounding gain (Jan 68 → May 85)

Feel free to ask any question about your numbers, risk factors, or preventive next steps.`
      }
    ];
    this.renderChatMessages();
  }

  handleUserQuestion(question) {
    const trimmed = question.trim();
    if (!trimmed) return;

    // Add user message
    this.chatHistory.push({
      sender: "user",
      time: "Just now",
      text: trimmed
    });
    this.renderChatMessages();

    // Show AI thinking indicator
    this.showTypingIndicator();

    setTimeout(() => {
      this.hideTypingIndicator();
      const aiReply = this.generateContextualAnswer(trimmed);
      this.chatHistory.push({
        sender: "si",
        time: "Just now",
        text: aiReply
      });
      this.renderChatMessages();
    }, 700);
  }

  generateContextualAnswer(query) {
    const q = query.toLowerCase();
    const s = prevntivData.score;
    const v = prevntivData.vitals;
    const p = prevntivData.patient;

    if (q.includes("record") || q.includes("document") || q.includes("pdf") || q.includes("discharge") || q.includes("access") || q.includes("delete") || q.includes("upload") || q.includes("storage") || q.includes("lal") || q.includes("cowin") || q.includes("insurance card")) {
      const rd = prevntivData.recordsDashboard || {};
      const totalDocs = rd.documents?.length || 12;
      const sharedDocs = rd.documents?.filter(d => !d.isPrivate).length || 7;
      const privateDocs = rd.documents?.filter(d => d.isPrivate).length || 5;
      return `### 📁 Patient Health Vault & Medical Records Insights
- **Document Inventory**: **${totalDocs} Total Documents** securely stored and encrypted in the Prevntiv cloud vault.
- **Storage Metrics**: **${rd.storage?.usedMB || 42.8} MB used of ${rd.storage?.totalMB || 500} MB (${rd.storage?.percentageText || '9%'})**.
- **Access Status**:
  - 🟢 **Shared with Doctors (${sharedDocs} documents)**: Accessible to Dr. Amit Sharma, Dr. Aditi Sharma, Dr. Sarah Chen, and City Hospital Team.
  - 🔒 **Private (${privateDocs} documents)**: Only accessible to you (Priya Sharma).
- **Key Recent Documents**:
  1. **Discharge_Clinical_Summary.pdf** (1.4 MB · Finalized 26 Jun 2026): Issued by Dr. Amit Sharma (Cardiology).
  2. **Blood_Test_Results_Q2.pdf** (2.8 MB · Reviewed 18 Jun 2026): CBC pathology from Dr. Lal PathLabs.
  3. **Insurance_Card_Front.jpeg** (840 KB · Active): Star Health Premier Gold policy #SH-99201.
  4. **Discharge_Summary_CityHosp.pdf** (3.1 MB · 14 Apr 2026): City Hospital Inpatient Wing.
  5. **Vaccination_Certificate_COVID.pdf** (620 KB · Verified Govt ID): CoWIN Vaccination Record.
- **Features & Controls**:
  - **Delete Action**: In accordance with your instruction, the 3-dots kebab menu has been replaced with a direct Delete button (🗑️) on each row with one-click trash and restore capability.
  - **Upload**: Click **"+ Upload Document"** to add lab PDFs, imaging, or prescriptions with custom category tagging.`;
    }

    if (q.includes("chat") || q.includes("aditi") || q.includes("vikram") || q.includes("neha") || q.includes("message") || q.includes("rosuvastatin") || q.includes("metformin") || q.includes("fatigue") || q.includes("care plan") || q.includes("thyroid")) {
      return `### 💬 Clinical Teleconsultation & Care Plan Insights
- **Active Physician**: **Dr. Aditi Sharma (Cardiology)** · Online (Active consultation session in progress).
- **Recent Clinical Dialogue**:
  - Inquired regarding potential fatigue symptoms following initiation of maintenance cardioprotective medications.
  - Recommended laboratory requisition for **CBC & Thyroid panel** to verify hormonal and metabolic baselines.
- **Active Medications**:
  - 🟢 **Rosuvastatin (10mg · Daily)**: Lipid-modulating statin therapy.
  - 🟢 **Metformin (500mg · Twice Daily)**: Glycemic and insulin sensitizer.
- **Next Scheduled Appointment**:
  - 📅 **Nov 15, 2024 at 10:00 AM**: Blood Work Follow-up with Dr. Aditi Sharma.
- **Clinical Health Tip**: Remember to take your thyroid medication on an empty stomach at least 30-60 minutes before breakfast.`;
    }

    if (q.includes("activity") || q.includes("calorie") || q.includes("burnt") || q.includes("burn") || q.includes("482") || q.includes("612") || q.includes("286") || q.includes("steps") || q.includes("goal") || q.includes("intensity")) {
      const act = prevntivData.activityDashboard || {};
      return `### ⚡ Activity Level & Calorie Expenditure Analysis
- **7-Day Average Burn**: **482 kcal / day** (Classified as **Good / Healthy Range**).
- **Peak Calorie Burn**: **612 kcal** recorded during evening workout on **16 Aug at 6:00 PM**.
- **Resting Baseline**: **286 kcal** recorded on **13 Aug at 10:00 AM** (Active recovery day).
- **Daily Goals Progress**:
  - **Calorie Goal**: **482 / 500 kcal (96% achieved)**
  - **Steps**: **6,820 steps**
  - **Distance**: **5.2 km**
  - **Active Time**: **48 min**
- **Activity Intensity Breakdown (Past 7 Days)**:
  - 🟢 **Active (400–600 kcal)**: **48% (3 days)**
  - 🔵 **Moderate (200–400 kcal)**: **24% (1 day)**
  - 🟣 **High Activity (>600 kcal)**: **22% (2 days)**
  - 🔴 **Low (<200 kcal)**: **6% (1 day)**
- **Clinical Recommendation**: Your activity level is consistent with recommended cardiovascular targets. Short post-meal walks sustain healthy glycemic regulation and enhance nocturnal sleep recovery.`;
    }

    if (q.includes("billing") || q.includes("balance") || q.includes("4500") || q.includes("4,500") || q.includes("payment") || q.includes("metropolis") || q.includes("unpaid") || q.includes("transaction")) {
      return `### 💳 Billing & Account Financial Summary
- **Total Outstanding Balance**: **Rs. 4,500**
- **Breakdown of Transactions**:
  1. **Lab Test - Metropolis (15 June)**: **Rs. 3,300** · Status: 🔴 **UNPAID** (Comprehensive metabolic and lipid profile testing).
  2. **Consultation - Dr. Sharma (20 June)**: **Rs. 1,200** · Status: 🟢 **PAID** (Pre-cardiology initial evaluation).
- **Payment Options**: Instant zero-fee checkout via UPI (Google Pay, PhonePe, Paytm, BHIM) or Credit/Debit Card.
- **Next Clinical Event**: Confirmed follow-up with **Dr. Ananya Sharma** on **26 June at 10:30 AM**.`;
    }

    if (q.includes("appointment") || q.includes("consult") || q.includes("chen") || q.includes("patel") || q.includes("emily") || q.includes("doctor") || q.includes("schedule")) {
      return `### 📅 Consultations & Clinical Appointments Synthesis
- **Upcoming Consultations**:
  1. **Dr. Sarah Chen (Cardiology)**: **26 June 2026, 10:30 AM · Video Consultation** (Status: **Scheduled**).
     - *Objective*: Routine cardiovascular follow-up.
     - *Telemetry Status*: BP (118/75 mmHg), HR (72 bpm), SpO2 (98%), and Temp (98.6°F) are optimal and pre-synced for clinical review.
  2. **Dr. Amit Patel (Dermatology)**: **28 June 2026, 02:15 PM · In-Person** (Status: **Canceling...**).
     - *Objective*: Skin rash consultation. Cancellation request is in concierge queue.
- **Historical Consultations**:
  3. **Dr. Emily Jones (General Practice)**: **15 June 2026, 09:00 AM · Chat** (Status: **Completed**).
     - *Outcome*: Prescription renewal for 90-day cardioprotective regimen approved.
  4. **Dr. Sarah Chen (Cardiology)**: **10 June 2026, 11:45 AM · In-Person** (Status: **Cancelled**).
     - *Reason*: Rescheduled by patient to today's video call.
- **Action Item**: Click **"Book Appointment"** to schedule new specialist consults at any time.`;
    }

    if (q.includes("93") || q.includes("lowest") || q.includes("dip") || q.includes("morning")) {
      return `### 📉 Analysis of Lowest SpO₂ Reading (93%)
- **Event**: **93% recorded on 14 Aug at 04:00 AM**.
- **Etiology**: Early morning transient oxygen saturation dips (92%–94%) are physiological phenomena typically associated with:
  1. **REM Sleep Muscle Atonia**: Reduced intercostal respiratory excursion.
  2. **Positional Supine Airway Collapse**: Minor postural hypopnea.
- **Clinical Significance**: Prompt recovery back to **97%–98%** confirms absence of sustained nocturnal hypoxemia or obstructive sleep apnea syndrome.
- **Recommendation**: Sleep in lateral decubitus (side-sleeping) posture with slight head elevation.`;
    }

    if (q.includes("78%") || q.includes("summary") || q.includes("16%") || q.includes("7 days") || q.includes("distribution")) {
      return `### 📊 7-Day SpO₂ Distribution Breakdown
Out of 168 aggregate telemetry points collected over the past week:
- 🟢 **Normal (≥95%)**: **78% (131 readings)** — Dominant physiological state with optimal hemoglobin saturation.
- 🟡 **Below Normal (90%–94%)**: **16% (27 readings)** — Confined to deep nocturnal sleep transitions.
- 🔴 **Low (<90%)**: **6% (10 readings)** — Transient momentary artifacts, resolving without clinical intervention.
- **Composite Mean**: **98% Average SpO₂**, verifying resilient pulmonary health.`;
    }

    if (q.includes("may") || q.includes("jump") || q.includes("spike") || q.includes("75") || q.includes("improvement")) {
      return `### 📈 Why did your score increase to 85 in May?
Your Vitality Score advanced from **75 in April to 85 in May** (+10 points) due to 3 physiological factors:
1. **Arterial Pressure Stabilization**: Blood pressure aligned at **${v.bloodPressure.value} mmHg**, reducing cardiovascular strain.
2. **Resting Heart Rate Regularity**: Resting pulse stabilized at **${v.heartRate.value} bpm** with lower diurnal variability.
3. **Resolution of Seasonal Fatigue**: Recovery from the mild respiratory allergy noted in April restored your SpO2 to **${v.spo2.value}%** and revitalized sleep quality.`;
    }

    if (q.includes("temperature") || q.includes("temp") || q.includes("100.6") || q.includes("98.9") || q.includes("98.6") || q.includes("fever") || q.includes("pyrexia")) {
      return `### 🌡️ Body Temperature Telemetry & Thermoregulatory Assessment
- **7-Day Average**: **98.9 °F** (Classified as **Normal / Normothermic**).
- **Diurnal Peak**: **100.6 °F** recorded on 15 Aug, 04:30 PM (and 26 Jun, 07:00 PM). Normal post-exertion physiological rise, resolving without antipyretics.
- **Basal Nadir**: **97.1 °F** (and nocturnal low of 96.5 °F at 12–04 AM), demonstrating normal circadian core cooling during slow-wave sleep.
- **Reading Distribution**:
  - **Optimal (≥95%)**: **78% (131 readings)**
  - **Below Normal**: **16% (27 readings)** — during early morning basal sleep.
  - **Low (<90%)**: **6% (10 readings)** — momentary sensor equilibration.
- **Clinical Impression**: Autonomic thermoregulation is intact with zero signs of systemic infection or sustained hyperthermia.`;
    }

    if (q.includes("hrv") || q.includes("variability") || q.includes("heart rate") || q.includes("zones") || q.includes("dr vivek") || q.includes("resting") || q.includes("128") || q.includes("48")) {
      return `### 🫀 Heart Rate Variability & Cardiovascular Telemetry Analysis
- **7-Day Average**: **72 bpm** (Classified as **Normal / Steady**).
- **Peak Exertion**: **128 bpm** recorded during physical exertion on 24 June, 6:45 PM. Recovery curve returned swiftly to baseline within physiological limits.
- **Basal Nocturnal Low**: **48 bpm** recorded on 22 June, 5:30 AM, demonstrating robust parasympathetic vagal reserve.
- **Heart Rate Zones Breakdown**:
  - **Zone 1 (Resting)**: **65%** (Optimal metabolic baseline)
  - **Zone 2 (Fat Burn)**: **20%**
  - **Zone 3 (Cardio)**: **10%**
  - **Zone 4 (Peak)**: **5%**
- **Dr. Vivek Sharma's Guidance**: Continue current cardiovascular regimen. Autonomic variability is well-buffered; maintain routine tracking of post-workout recovery.`;
    }

    if (q.includes("118/75") || q.includes("blood pressure") || q.includes("bp")) {
      return `### ❤️ Clinical Analysis: 118/75 mmHg
- **Classification**: **Normal / Optimal** according to the *American Heart Association (AHA)* guidelines (<120/80 mmHg).
- **Systolic (118)**: Reflects healthy ventricular contraction and elastic arterial wall recoil.
- **Diastolic (75)**: Represents appropriate resting resistance in peripheral capillaries.
- **Cardiovascular Risk**: Extremely low 10-year risk of hypertensive end-organ strain.
- **Recommendation**: Keep dietary sodium below 2,000 mg/day and continue your regular brisk walks.`;
    }

    if (q.includes("lifestyle") || q.includes("75%") || q.includes("improve") || q.includes("optimize")) {
      return `### 🎯 Lifestyle Factor Optimization Plan (Target: 88%+)
Currently, **Lifestyle Factors** sit at **75%** (compared to your 92% BMI Impact and 88% Medical Conditions). Here is your personalized Prevntiv SI action blueprint:
1. **Sleep Optimization**: Increase nightly sleep from 6.8 hrs to **7.5 - 8.0 hrs**. Sleep regularity contributes up to +8% to this category.
2. **Hydration Strategy**: Maintain 2.4 - 2.8 Liters of water daily, especially before evening workouts.
3. **Micro-Recovery Breaks**: Introduce 5-minute diaphragmatic breathing twice daily to sustain low resting heart rate (currently 72 bpm).
Adopting these will raise your Lifestyle score from 75% to **88%**, driving your Overall Health Score toward **88-90**.`;
    }

    if (q.includes("june") || q.includes("projection") || q.includes("target") || q.includes("forecast") || q.includes("88")) {
      return `### 🔮 June Vitality Forecast: 88 Index
The projected score of **88 in June** is computed by our predictive wellness index model:
- **Baseline Foundation**: Your May peak of 85 provides strong physiological momentum.
- **Positive Predictors**: BMI 22.4 (stable), SpO2 99% (optimal pulmonary function), and zero reported chronic symptoms.
- **Variance Threshold**: Maintaining your current weekly movement and avoiding acute sleep deficits will solidify an 88 reading by mid-June.`;
    }

    if (q.includes("bmi") || q.includes("weight") || q.includes("height")) {
      return `### ⚖️ BMI & Body Composition Assessment
- **Current BMI**: **22.4 kg/m²** (Height: ${p.height}, Weight: ${p.weight}).
- **Clinical Category**: **Normal / Healthy Weight** (International threshold: 18.5 - 24.9).
- **Impact on Score**: Contributes **92%** to your health index.
- **Metabolic Risk**: At 22.4, risk for insulin resistance, visceral adiposity, and metabolic syndrome is exceptionally low.`;
    }

    // Default medical context synthesis
    return `### 🩺 Prevntiv SI Clinical Response
Based on your real-time dashboard data for **${p.name}** (Score: **${s.current}**, Vitals: **${v.bloodPressure.value} mmHg**, **${v.heartRate.value} bpm**, **${v.temperature.value}°F**, **${v.spo2.value}%**):
- All four primary vital signs reside strictly within asymptomatic physiological target ranges.
- Your composite risk profile is categorized as **Low Risk Profile**.
- No acute clinical alerts are pending. Would you like me to explain any specific vital parameter or generate an exportable physician brief?`;
  }

  showTypingIndicator() {
    const container = document.getElementById("si-chat-messages");
    if (!container) return;
    const indicator = document.createElement("div");
    indicator.id = "si-typing-indicator";
    indicator.className = "flex items-start gap-2.5 my-2";
    indicator.innerHTML = `
      <div class="w-7 h-7 rounded-lg bg-[#029C6B] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">SI</div>
      <div class="bg-slate-100 rounded-2xl rounded-tl-sm px-4 py-2.5 text-xs text-slate-500 flex items-center gap-1.5">
        <span class="w-1.5 h-1.5 bg-[#029C6B] rounded-full animate-bounce"></span>
        <span class="w-1.5 h-1.5 bg-[#029C6B] rounded-full animate-bounce" style="animation-delay: 0.2s"></span>
        <span class="w-1.5 h-1.5 bg-[#029C6B] rounded-full animate-bounce" style="animation-delay: 0.4s"></span>
        <span class="ml-1 text-slate-400">Prevntiv SI synthesizing context...</span>
      </div>
    `;
    container.appendChild(indicator);
    container.scrollTop = container.scrollHeight;
  }

  hideTypingIndicator() {
    document.getElementById("si-typing-indicator")?.remove();
  }

  renderChatMessages() {
    const container = document.getElementById("si-chat-messages");
    if (!container) return;

    container.innerHTML = this.chatHistory.map(msg => {
      const isUser = msg.sender === "user";
      return `
        <div class="flex items-start gap-2.5 my-3 ${isUser ? 'flex-row-reverse' : ''}">
          <div class="w-7 h-7 rounded-lg ${isUser ? 'bg-slate-800 text-white' : 'bg-[#029C6B] text-white'} flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-sm">
            ${isUser ? 'PS' : 'SI'}
          </div>
          <div class="max-w-[85%] rounded-2xl ${isUser ? 'bg-[#029C6B] text-white rounded-tr-sm px-4 py-2.5 text-xs' : 'bg-slate-50 border border-slate-200/90 text-slate-800 rounded-tl-sm px-4 py-3 text-xs leading-relaxed shadow-sm'}">
            <div class="prose prose-sm max-w-none">
              ${this.formatMarkdown(msg.text)}
            </div>
            <div class="text-[10px] mt-1.5 ${isUser ? 'text-emerald-100' : 'text-slate-400'} text-right">
              ${msg.time}
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.scrollTop = container.scrollHeight;
  }

  formatMarkdown(text) {
    let html = text
      .replace(/### (.*?)\n/g, '<h4 class="font-bold text-slate-900 text-xs mb-1.5 mt-0.5">$1</h4>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
      .replace(/^- (.*$)/gim, '<li class="ml-4 list-disc my-0.5">$1</li>')
      .replace(/^\d+\. (.*$)/gim, '<li class="ml-4 list-decimal my-0.5">$1</li>')
      .replace(/\n\n/g, '<p class="my-1.5"></p>')
      .replace(/\n/g, '<br/>');
    return html;
  }

  bindEvents() {
    // Backdrop click
    document.getElementById("prevntiv-si-backdrop")?.addEventListener("click", () => this.closeCopilotDrawer());
    document.getElementById("close-si-drawer-btn")?.addEventListener("click", () => this.closeCopilotDrawer());

    // Chat submit
    const chatForm = document.getElementById("si-chat-form");
    const chatInput = document.getElementById("si-chat-input");
    chatForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!chatInput) return;
      const q = chatInput.value;
      if (q.trim()) {
        this.handleUserQuestion(q);
        chatInput.value = "";
      }
    });

    // Floating Button click
    document.getElementById("prevntiv-si-floating-trigger")?.addEventListener("click", () => {
      this.openCopilotDrawer();
    });

    // Print / Export PDF button
    document.getElementById("si-export-pdf-btn")?.addEventListener("click", () => {
      this.exportClinicalBrief();
    });
  }

  exportClinicalBrief() {
    showToast("Generating Prevntiv SI Clinical Brief...");
    setTimeout(() => {
      window.print();
    }, 400);
  }
}
