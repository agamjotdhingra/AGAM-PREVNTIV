/**
 * Prevntiv Central Reactive Data Store
 * Matches exact patient parameters from Prevntiv clinical dashboard
 */
const prevntivData = {
  patient: {
    id: "PRV-882-901",
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    avatar: "assets/priya_avatar_circle.png",
    age: "31 Yrs",
    gender: "Female",
    bloodGroup: "O+",
    height: "165 cm",
    weight: "62 kg",
    bmi: "22.4",
    bmiCategory: "Normal Weight (Healthy range 18.5 - 24.9)",
    primaryPhysician: "Dr. Ananya Roy, MD (Cardiometabolic Specialist)",
    emergencyContact: {
      name: "Rohan Sharma (Spouse)",
      phone: "+91 98765 43210"
    },
    allergies: "No known pharmacological allergies",
    chronicConditions: "None reported",
    insurance: "Star Health Premier #SH-99201"
  },

  score: {
    current: 85,
    max: 100,
    riskProfile: "Low Risk Profile",
    riskCategory: "Optimal Tier",
    percentile: "Top 12% in age cohort (30-35 yrs)",
    narrative: "Great job, Priya! Your health is on track. Keep maintaining your healthy habits to stay at your best.",
    lastUpdated: "26 JUNE 2026",
    contributingFactors: [
      {
        id: "bmi",
        name: "BMI Impact",
        percentage: 92,
        status: "Optimal",
        description: "BMI of 22.4 is within ideal lean metabolic parameters for adult females.",
        recommendation: "Maintain current caloric equilibrium and lean muscle distribution."
      },
      {
        id: "conditions",
        name: "Medical Conditions",
        percentage: 88,
        status: "Excellent",
        description: "Zero chronic ailments, normal lipid panel history, zero active medications.",
        recommendation: "Continue routine biannual prophylactic screenings."
      },
      {
        id: "lifestyle",
        name: "Lifestyle Factors",
        percentage: 75,
        status: "Good - Upside Available",
        description: "Consistent cardiovascular activity recorded; average sleep at 6.8 hrs/night.",
        recommendation: "Increasing restorative REM sleep to 7.5+ hrs will elevate this factor to 88%."
      }
    ]
  },

  vitals: {
    records: {
      id: "records",
      label: "RECORDS",
      value: "12",
      unit: "docs",
      status: "UPDATED",
      badgeClass: "pill-badge-mint",
      textColor: "#029C6B",
      clinicalTarget: "All Patient Records Synced",
      measurementMethod: "Encrypted Cloud Health Vault (500 MB Quota)",
      measuredAt: "Updated 26 June 2026",
      history: [
        { date: "10 Jan 2025", value: "Vaccination Cert" },
        { date: "14 Apr 2026", value: "Discharge CityHosp" },
        { date: "05 May 2026", value: "Insurance Card" },
        { date: "18 Jun 2026", value: "Blood Test Q2" },
        { date: "26 Jun 2026", value: "Discharge Clinical Summary" }
      ],
      interpretation: "12 encrypted medical records on file (7 shared with doctors, 5 private). Total storage usage: 42.8 MB of 500 MB (9%)."
    },
    activity: {
      id: "activity",
      label: "ACTIVITY LEVEL",
      value: "482",
      unit: "kcal",
      status: "GOOD",
      badgeClass: "pill-badge-mint",
      textColor: "#029C6B",
      clinicalTarget: "400 - 600 kcal/day",
      measurementMethod: "Continuous Tri-Axial Accelerometry & Active Calorimetry",
      measuredAt: "Today, Past 7 Days Avg",
      history: [
        { date: "12 Aug", value: 450 },
        { date: "13 Aug", value: 286 },
        { date: "14 Aug", value: 510 },
        { date: "15 Aug", value: 495 },
        { date: "16 Aug", value: 612 },
        { date: "17 Aug", value: 470 },
        { date: "18 Aug", value: 550 }
      ],
      interpretation: "Daily active calorie burn averaging 482 kcal indicates healthy metabolic expenditure and cardiovascular conditioning."
    },
    bloodPressure: {
      id: "bloodPressure",
      label: "BLOOD PRESSURE",
      value: "118/75",
      systolic: 118,
      diastolic: 75,
      unit: "mmHg",
      status: "NORMAL",
      badgeClass: "pill-badge-mint",
      textColor: "#029C6B",
      clinicalTarget: "< 120/80 mmHg",
      measurementMethod: "Digital Automated Brachial Cuff",
      measuredAt: "Today, 08:15 AM",
      history: [
        { date: "20 Jun", value: "116/74" },
        { date: "22 Jun", value: "120/76" },
        { date: "24 Jun", value: "119/75" },
        { date: "26 Jun", value: "118/75" }
      ],
      interpretation: "Systolic and diastolic pressures are optimal, reflecting healthy arterial compliance and low vascular resistance."
    },
    heartRate: {
      id: "heartRate",
      label: "HEART RATE",
      value: "72",
      unit: "bpm",
      status: "STEADY",
      badgeClass: "pill-badge-mint",
      textColor: "#2563EB",
      clinicalTarget: "60 - 100 bpm",
      measurementMethod: "Continuous Optical PPG Sensor",
      measuredAt: "Today, 08:15 AM",
      history: [
        { date: "20 Jun", value: 74 },
        { date: "22 Jun", value: 70 },
        { date: "24 Jun", value: 73 },
        { date: "26 Jun", value: 72 }
      ],
      interpretation: "Resting pulse of 72 bpm demonstrates robust autonomic tone and efficient myocardial stroke volume."
    },
    temperature: {
      id: "temperature",
      label: "TEMPERATURE",
      value: "98.6",
      unit: "°F",
      status: "ORAL",
      badgeClass: "pill-badge-mint",
      textColor: "#EA580C",
      clinicalTarget: "97.8 - 99.1 °F",
      measurementMethod: "Sublingual Digital Oral Thermometer",
      measuredAt: "Today, 07:45 AM",
      history: [
        { date: "20 Jun", value: 98.4 },
        { date: "22 Jun", value: 98.6 },
        { date: "24 Jun", value: 98.5 },
        { date: "26 Jun", value: 98.6 }
      ],
      interpretation: "Normothermic basal temperature, verifying healthy circadian metabolic regulation and absence of pyrexia or systemic inflammation."
    },
    spo2: {
      id: "spo2",
      label: "SPO2",
      value: "99",
      unit: "%",
      status: "OPTIMAL",
      badgeClass: "pill-badge-mint",
      textColor: "#7C3AED",
      clinicalTarget: "95 - 100 %",
      measurementMethod: "Dual-Wavelength Pulse Oximetry",
      measuredAt: "Today, 08:15 AM",
      history: [
        { date: "20 Jun", value: 98 },
        { date: "22 Jun", value: 99 },
        { date: "24 Jun", value: 99 },
        { date: "26 Jun", value: 99 }
      ],
      interpretation: "Peripheral capillary oxygen saturation of 99% demonstrates superior alveolar gas exchange and respiratory efficiency."
    }
  },

  trends: {
    activeTimeframe: "Month",
    Month: {
      subtitle: "Aggregated wellness index vs target projection.",
      data: [
        { label: "Jan", value: 68, type: "recorded", highlight: false, note: "Baseline intake score" },
        { label: "Feb", value: 72, type: "recorded", highlight: false, note: "Improved hydration & step goals" },
        { label: "Mar", value: 78, type: "recorded", highlight: false, note: "Dietary optimization begun" },
        { label: "Apr", value: 75, type: "recorded", highlight: false, note: "Mild seasonal allergic fatigue" },
        { label: "May", value: 85, type: "recorded", highlight: true, note: "Peak vitality: steady vitals & low stress" },
        { label: "Jun", value: 88, type: "projected", highlight: false, note: "AI target forecast based on consistency" }
      ]
    },
    Week: {
      subtitle: "Weekly rolling vitality progression vs 7-day target.",
      data: [
        { label: "W1", value: 82, type: "recorded", highlight: false, note: "Stable resting metrics" },
        { label: "W2", value: 83, type: "recorded", highlight: false, note: "Strength training started" },
        { label: "W3", value: 84, type: "recorded", highlight: false, note: "Consistent sleep schedule" },
        { label: "W4", value: 85, type: "recorded", highlight: true, note: "Current milestone peak" },
        { label: "W5", value: 87, type: "projected", highlight: false, note: "Anticipated continued progression" }
      ]
    },
    Day: {
      subtitle: "Daily intraday vitality readings over the last week.",
      data: [
        { label: "Mon", value: 83, type: "recorded", highlight: false, note: "Workweek launch" },
        { label: "Tue", value: 84, type: "recorded", highlight: false, note: "Optimal recovery" },
        { label: "Wed", value: 84, type: "recorded", highlight: false, note: "Consistent hydration" },
        { label: "Thu", value: 85, type: "recorded", highlight: false, note: "Aerobic target achieved" },
        { label: "Fri", value: 85, type: "recorded", highlight: true, note: "Current active day" },
        { label: "Sat", value: 86, type: "projected", highlight: false, note: "Projected weekend score" }
      ]
    }
  },

  notifications: [
    {
      id: 1,
      title: "Vitality Milestone Achieved!",
      time: "2 hours ago",
      text: "Your overall health score increased to 85 this month (+10 points vs April).",
      read: false,
      badge: "Score"
    },
    {
      id: 2,
      title: "Dr. Ananya Roy Note",
      time: "Yesterday",
      text: "Recent blood pressure readings (118/75) look fantastic. Keep up the brisk morning walks.",
      read: false,
      badge: "Clinical"
    },
    {
      id: 3,
      title: "Upcoming Prophylactic Panel",
      time: "3 days ago",
      text: "Your biannual preventive lipid and glycemic blood profile is scheduled for July 15, 2026.",
      read: true,
      badge: "Schedule"
    }
  ],

  spo2Dashboard: {
    userName: "Ray",
    selectedDate: "26 June 2026",
    summary: {
      normalPercentage: 78,
      normalCount: 131,
      belowNormalPercentage: 16,
      belowNormalCount: 27,
      lowPercentage: 6,
      lowCount: 10,
      healthyRangeText: "Normal SpO₂ range is 95% - 100%. Consistent low levels may need clinical attention."
    },
    stats: {
      highest: { value: "99%", timestamp: "On 16 Aug, 10:00 PM" },
      lowest: { value: "93%", timestamp: "On 14 Aug, 04:00 AM" },
      average: { value: "98%", timestamp: "On 16 Aug, 10:00 PM" }
    },
    trends: {
      activeTimeframe: "Hourly",
      Hourly: {
        labels: ["06:00 PM", "07:00 PM", "08:00 PM", "09:00 PM", "10:00 PM"],
        points: [
          { time: "06:00 PM", val: 96, x: 30, y: 84 },
          { time: "06:40 PM", val: 97, x: 130, y: 68 },
          { time: "07:20 PM", val: 97.5, x: 230, y: 58 },
          { time: "08:00 PM", val: 96, x: 330, y: 84 },
          { time: "08:40 PM", val: 95.5, x: 410, y: 92 },
          { time: "09:00 PM", val: 98, x: 480, y: 50 },
          { time: "09:30 PM", val: 98.8, x: 530, y: 38 },
          { time: "10:00 PM", val: 97, x: 580, y: 68 }
        ],
        svgPath: "M 30,84 C 80,82 100,68 130,68 C 170,68 200,56 230,58 C 270,60 300,84 330,84 C 360,84 380,94 410,92 C 440,90 460,55 480,50 C 500,45 520,38 530,38 C 550,38 565,60 580,68",
        svgArea: "M 30,84 C 80,82 100,68 130,68 C 170,68 200,56 230,58 C 270,60 300,84 330,84 C 360,84 380,94 410,92 C 440,90 460,55 480,50 C 500,45 520,38 530,38 C 550,38 565,60 580,68 L 580,180 L 30,180 Z"
      },
      Daily: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        points: [
          { time: "Mon", val: 97, x: 40, y: 68 },
          { time: "Tue", val: 98, x: 170, y: 50 },
          { time: "Wed", val: 97, x: 300, y: 68 },
          { time: "Thu", val: 99, x: 440, y: 35 },
          { time: "Fri", val: 98, x: 570, y: 50 }
        ],
        svgPath: "M 40,68 C 100,60 120,50 170,50 C 230,50 250,68 300,68 C 360,68 390,35 440,35 C 500,35 520,50 570,50",
        svgArea: "M 40,68 C 100,60 120,50 170,50 C 230,50 250,68 300,68 C 360,68 390,35 440,35 C 500,35 520,50 570,50 L 570,180 L 40,180 Z"
      },
      Weekly: {
        labels: ["W1", "W2", "W3", "W4"],
        points: [
          { time: "W1", val: 97, x: 50, y: 68 },
          { time: "W2", val: 97.5, x: 220, y: 60 },
          { time: "W3", val: 98, x: 390, y: 50 },
          { time: "W4", val: 98.5, x: 560, y: 42 }
        ],
        svgPath: "M 50,68 C 120,66 170,60 220,60 C 290,60 340,50 390,50 C 460,50 510,42 560,42",
        svgArea: "M 50,68 C 120,66 170,60 220,60 C 290,60 340,50 390,50 C 460,50 510,42 560,42 L 560,180 L 50,180 Z"
      },
      Monthly: {
        labels: ["Mar", "Apr", "May", "Jun"],
        points: [
          { time: "Mar", val: 96.5, x: 50, y: 76 },
          { time: "Apr", val: 96, x: 220, y: 84 },
          { time: "May", val: 98, x: 390, y: 50 },
          { time: "Jun", val: 98.2, x: 560, y: 46 }
        ],
        svgPath: "M 50,76 C 120,78 170,84 220,84 C 290,84 340,52 390,50 C 460,48 510,46 560,46",
        svgArea: "M 50,76 C 120,78 170,84 220,84 C 290,84 340,52 390,50 C 460,48 510,46 560,46 L 560,180 L 50,180 Z"
      }
    },
    recentReadings: [
      { time: "10:00 PM", value: "98%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "08:00 PM", value: "97%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "08:00 PM", value: "96%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "07:00 PM", value: "97%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "06:00 PM", value: "96%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" }
    ],
    extendedReadings: [
      { time: "05:00 PM", value: "98%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "03:30 PM", value: "97%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "12:00 PM", value: "98%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "08:00 AM", value: "96%", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter" },
      { time: "04:00 AM", value: "93%", status: "Below Normal", statusColor: "#F59E0B", source: "Nocturnal Holter" }
    ],
    clinicalInsights: [
      "SpO₂ levels are within normal range for most of the time.",
      "Slight dip observed around early morning hours.",
      "No critical events detected in the selected period."
    ],
    tip: "Encourage patient to continue maintaining good sleep posture and regular physical activity."
  },

  hrvDashboard: {
    userName: "Ray",
    patientInitials: "RS",
    title: "Heart Rate Details",
    subtitle: "Track and analyze cardiovascular health and heart rate variability",
    dateRange: "20 June - 26 June 2026",
    stats: {
      average: { value: "72", unit: "bpm", badge: "Normal", subtitle: "Past 7 Days" },
      highest: { value: "128", unit: "bpm", subtitle: "On 24 Jun, 6:45 PM" },
      lowest: { value: "48", unit: "bpm", subtitle: "On 22 Jun, 5:30 AM" }
    },
    zones: {
      resting: { label: "Zone 1 (Resting)", percentage: 65, color: "#029C6B" },
      fatBurn: { label: "Zone 2 (Fat Burn)", percentage: 20, color: "#F59E0B" },
      cardio: { label: "Zone 3 (Cardio)", percentage: 10, color: "#EA580C" },
      peak: { label: "Zone 4 (Peak)", percentage: 5, color: "#EF4444" },
      callout: {
        title: "Healthy Heart Rate",
        text: "Your heart rate distribution is consistent with good cardiovascular health."
      }
    },
    trends: {
      activeTimeframe: "Daily",
      Daily: {
        labels: ["20 Jun", "21 Jun", "22 Jun", "23 Jun", "24 Jun", "25 Jun", "26 Jun"],
        points: [
          { date: "20 Jun", time: "20 Jun", val: 70, x: 30, y: 125 },
          { date: "21 Jun", time: "21 Jun", val: 72, x: 120, y: 122 },
          { date: "22 Jun", time: "22 Jun", val: 48, x: 210, y: 158 },
          { date: "23 Jun", time: "23 Jun", val: 75, x: 300, y: 117.5 },
          { date: "24 Jun", time: "24 Jun", val: 128, x: 390, y: 38 },
          { date: "25 Jun", time: "25 Jun", val: 69, x: 480, y: 126.5 },
          { date: "26 Jun", time: "26 Jun", val: 72, x: 570, y: 122 }
        ],
        svgPath: "M 30,125 C 60,125 90,122 120,122 C 150,122 180,158 210,158 C 240,158 270,125 300,117.5 C 335,110 360,38 390,38 C 420,38 450,124 480,126.5 C 510,128 540,122 570,122",
        svgArea: "M 30,125 C 60,125 90,122 120,122 C 150,122 180,158 210,158 C 240,158 270,125 300,117.5 C 335,110 360,38 390,38 C 420,38 450,124 480,126.5 C 510,128 540,122 570,122 L 570,190 L 30,190 Z"
      },
      Hourly: {
        labels: ["12:00 PM", "02:00 PM", "04:00 PM", "06:00 PM", "08:00 PM", "10:00 PM"],
        points: [
          { date: "Today", time: "12:00 PM", val: 68, x: 40, y: 128 },
          { date: "Today", time: "02:00 PM", val: 74, x: 140, y: 119 },
          { date: "Today", time: "04:00 PM", val: 82, x: 250, y: 107 },
          { date: "Today", time: "06:45 PM", val: 128, x: 360, y: 38 },
          { date: "Today", time: "08:00 PM", val: 75, x: 460, y: 117.5 },
          { date: "Today", time: "10:00 PM", val: 70, x: 560, y: 125 }
        ],
        svgPath: "M 40,128 C 80,128 100,119 140,119 C 190,119 210,107 250,107 C 300,107 330,38 360,38 C 400,38 430,117 460,117.5 C 500,118 530,125 560,125",
        svgArea: "M 40,128 C 80,128 100,119 140,119 C 190,119 210,107 250,107 C 300,107 330,38 360,38 C 400,38 430,117 460,117.5 C 500,118 530,125 560,125 L 560,190 L 40,190 Z"
      },
      Weekly: {
        labels: ["W1 (Jun)", "W2 (Jun)", "W3 (Jun)", "W4 (Jun)"],
        points: [
          { date: "W1", time: "Week 1", val: 74, x: 60, y: 119 },
          { date: "W2", time: "Week 2", val: 71, x: 220, y: 123.5 },
          { date: "W3", time: "Week 3", val: 70, x: 380, y: 125 },
          { date: "W4", time: "Week 4", val: 72, x: 540, y: 122 }
        ],
        svgPath: "M 60,119 C 120,120 160,123.5 220,123.5 C 280,123.5 320,125 380,125 C 440,125 480,122 540,122",
        svgArea: "M 60,119 C 120,120 160,123.5 220,123.5 C 280,123.5 320,125 380,125 C 440,125 480,122 540,122 L 540,190 L 60,190 Z"
      },
      Monthly: {
        labels: ["Mar", "Apr", "May", "Jun"],
        points: [
          { date: "Mar", time: "March", val: 76, x: 60, y: 116 },
          { date: "Apr", time: "April", val: 75, x: 220, y: 117.5 },
          { date: "May", time: "May", val: 73, x: 380, y: 120.5 },
          { date: "Jun", time: "June", val: 72, x: 540, y: 122 }
        ],
        svgPath: "M 60,116 C 120,116 160,117.5 220,117.5 C 280,117.5 320,120.5 380,120.5 C 440,120.5 480,122 540,122",
        svgArea: "M 60,116 C 120,116 160,117.5 220,117.5 C 280,117.5 320,120.5 380,120.5 C 440,120.5 480,122 540,122 L 540,190 L 60,190 Z"
      }
    },
    recentReadings: [
      { time: "26 Jun, 10:00 PM", hr: "70", status: "Normal", statusColor: "#029C6B", source: "Apple Watch" },
      { time: "26 Jun, 08:00 PM", hr: "75", status: "Normal", statusColor: "#029C6B", source: "Apple Watch" },
      { time: "26 Jun, 06:45 PM", hr: "128", status: "Elevated", statusColor: "#F59E0B", source: "Apple Watch" }
    ],
    extendedReadings: [
      { time: "25 Jun, 11:30 PM", hr: "68", status: "Normal", statusColor: "#029C6B", source: "Apple Watch" },
      { time: "25 Jun, 07:15 PM", hr: "72", status: "Normal", statusColor: "#029C6B", source: "Apple Watch" },
      { time: "24 Jun, 06:45 PM", hr: "128", status: "Elevated", statusColor: "#F59E0B", source: "Apple Watch" },
      { time: "23 Jun, 08:00 AM", hr: "64", status: "Normal", statusColor: "#029C6B", source: "Apple Watch" },
      { time: "22 Jun, 05:30 AM", hr: "48", status: "Normal (Basal)", statusColor: "#029C6B", source: "Apple Watch" }
    ],
    clinicalInsights: [
      "Heart rate recovery after exercise is within normal limits.",
      "Resting heart rate indicates good cardiovascular fitness."
    ],
    doctorNote: {
      author: "Dr. Vivek Sharma's Note",
      text: "Continue current cardiovascular routine. Heart rate variability looks stable. Keep monitoring post-workout peaks."
    }
  },

  temperatureDashboard: {
    userName: "Ray",
    selectedDate: "26 June 2026",
    summary: {
      normalPercentage: 78,
      normalCount: 131,
      belowNormalPercentage: 16,
      belowNormalCount: 27,
      lowPercentage: 6,
      lowCount: 10,
      healthyRangeText: "Normal SpO₂ range is 95% - 100%. Consistent low levels may need clinical attention."
    },
    stats: {
      highest: { value: "100.6 °F", timestamp: "On 15 Aug, 04:30 PM" },
      lowest: { value: "97.1 °F", timestamp: "On 13 Aug, 06:20 PM" },
      average: { value: "98.9 °F", status: "Normal", timestamp: "Past 7 Days" }
    },
    trends: {
      activeTimeframe: "Hourly",
      Hourly: {
        labels: ["12 AM", "04 AM", "08 AM", "12 PM", "04 PM", "08 PM", "12 AM"],
        points: [
          { time: "12 AM", val: 96.5, x: 30, y: 153 },
          { time: "04 AM", val: 96.8, x: 120, y: 146 },
          { time: "08 AM", val: 97.8, x: 210, y: 123 },
          { time: "12 PM", val: 99.4, x: 300, y: 86 },
          { time: "04 PM", val: 100.2, x: 390, y: 67 },
          { time: "08 PM", val: 98.8, x: 480, y: 100 },
          { time: "12 AM", val: 99.1, x: 570, y: 93 }
        ],
        svgPath: "M 30,153 C 60,154 90,148 120,146 C 150,144 180,135 210,123 C 240,110 270,95 300,86 C 330,76 360,67 390,67 C 420,67 450,96 480,100 C 510,102 540,94 570,93",
        svgArea: "M 30,153 C 60,154 90,148 120,146 C 150,144 180,135 210,123 C 240,110 270,95 300,86 C 330,76 360,67 390,67 C 420,67 450,96 480,100 C 510,102 540,94 570,93 L 570,185 L 30,185 Z"
      },
      Daily: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        points: [
          { time: "Mon", val: 98.4, x: 30, y: 109 },
          { time: "Tue", val: 98.6, x: 120, y: 104 },
          { time: "Wed", val: 98.5, x: 210, y: 106 },
          { time: "Thu", val: 99.1, x: 300, y: 93 },
          { time: "Fri", val: 100.6, x: 390, y: 58 },
          { time: "Sat", val: 98.7, x: 480, y: 102 },
          { time: "Sun", val: 98.6, x: 570, y: 104 }
        ],
        svgPath: "M 30,109 C 75,107 90,104 120,104 C 165,104 180,106 210,106 C 255,106 270,93 300,93 C 345,93 360,58 390,58 C 435,58 450,102 480,102 C 525,102 540,104 570,104",
        svgArea: "M 30,109 C 75,107 90,104 120,104 C 165,104 180,106 210,106 C 255,106 270,93 300,93 C 345,93 360,58 390,58 C 435,58 450,102 480,102 C 525,102 540,104 570,104 L 570,185 L 30,185 Z"
      },
      Weekly: {
        labels: ["W1", "W2", "W3", "W4"],
        points: [
          { time: "W1", val: 98.4, x: 50, y: 109 },
          { time: "W2", val: 98.7, x: 220, y: 102 },
          { time: "W3", val: 98.9, x: 390, y: 97 },
          { time: "W4", val: 98.6, x: 560, y: 104 }
        ],
        svgPath: "M 50,109 C 135,109 170,102 220,102 C 305,102 340,97 390,97 C 475,97 510,104 560,104",
        svgArea: "M 50,109 C 135,109 170,102 220,102 C 305,102 340,97 390,97 C 475,97 510,104 560,104 L 560,185 L 50,185 Z"
      },
      Monthly: {
        labels: ["Mar", "Apr", "May", "Jun"],
        points: [
          { time: "Mar", val: 98.5, x: 50, y: 106 },
          { time: "Apr", val: 98.7, x: 220, y: 102 },
          { time: "May", val: 98.6, x: 390, y: 104 },
          { time: "Jun", val: 98.9, x: 560, y: 97 }
        ],
        svgPath: "M 50,106 C 135,106 170,102 220,102 C 305,102 340,104 390,104 C 475,104 510,97 560,97",
        svgArea: "M 50,106 C 135,106 170,102 220,102 C 305,102 340,104 390,104 C 475,104 510,97 560,97 L 560,185 L 50,185 Z"
      }
    },
    recentReadings: [
      { time: "10:00 PM", temp: "98.6", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false },
      { time: "08:00 PM", temp: "99.8", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false },
      { time: "08:00 PM", temp: "99.1", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false },
      { time: "07:00 PM", temp: "100.6", status: "Normal", statusColor: "#F59E0B", source: "Pulse Oximeter", highlighted: true },
      { time: "06:00 PM", temp: "99.3", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false }
    ],
    extendedReadings: [
      { time: "04:00 PM", temp: "100.2", status: "Elevated", statusColor: "#F59E0B", source: "Pulse Oximeter", highlighted: false },
      { time: "12:00 PM", temp: "99.4", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false },
      { time: "08:00 AM", temp: "97.8", status: "Normal", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false },
      { time: "04:00 AM", temp: "96.8", status: "Normal (Basal)", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false },
      { time: "12:00 AM", temp: "96.5", status: "Normal (Basal)", statusColor: "#029C6B", source: "Pulse Oximeter", highlighted: false }
    ],
    clinicalInsights: [
      "SpO₂ levels are within normal range for most of the time.",
      "Slight dip observed around early morning hours.",
      "No critical events detected in the selected period."
    ],
    tip: "Encourage patient to continue maintaining good sleep posture and regular physical activity."
  },

  // ==========================================
  // APPOINTMENTS DASHBOARD DATA
  // Matching Appointments Screen UI & Features
  // ==========================================
  appointmentsDashboard: {
    userName: "Ray",
    subtitle: "Manage your upcoming and past consultations.",
    appointments: [
      {
        id: "apt-1",
        date: "26 June 2026",
        time: "10:30 AM",
        doctor: {
          name: "Dr. Sarah Chen",
          specialty: "Cardiology",
          avatar: "assets/dr_chen.png",
          initials: "SC"
        },
        consultationType: "Video",
        typeIcon: "video",
        status: "Scheduled",
        statusClass: "scheduled",
        statusColor: "#029C6B",
        reason: "Routine follow-up",
        action: "Cancel",
        actionType: "cancel",
        notes: null
      },
      {
        id: "apt-2",
        date: "28 June 2026",
        time: "02:15 PM",
        doctor: {
          name: "Dr. Amit Patel",
          specialty: "Dermatology",
          avatar: "assets/dr_patel.png",
          initials: "AP"
        },
        consultationType: "In-Person",
        typeIcon: "in-person",
        status: "Scheduled",
        statusClass: "scheduled",
        statusColor: "#029C6B",
        reason: "Skin rash consultation",
        action: "Canceling...",
        actionType: "canceling",
        notes: null
      },
      {
        id: "apt-3",
        date: "15 June 2026",
        time: "09:00 AM",
        doctor: {
          name: "Dr. Emily Jones",
          specialty: "General Practice",
          avatar: null,
          initials: "EJ"
        },
        consultationType: "Chat",
        typeIcon: "chat",
        status: "Completed",
        statusClass: "completed",
        statusColor: "#64748B",
        reason: "Prescription refill",
        action: "View Notes",
        actionType: "notes",
        notes: {
          consultationDate: "15 June 2026, 09:00 AM",
          doctor: "Dr. Emily Jones (General Practice)",
          type: "Chat Consultation",
          chiefComplaint: "Prescription refill for maintenance cardioprotective medication.",
          assessment: "Patient telemetry demonstrates steady resting heart rate (72 bpm), baseline BP 118/75 mmHg, and healthy oxygenation (98%). No adverse symptoms reported.",
          prescription: "Prescription renewed for 90 days. Maintenance dosage unchanged.",
          plan: "Continue daily continuous physiological telemetry monitoring. Follow up in 3 months or as required."
        }
      },
      {
        id: "apt-4",
        date: "10 June 2026",
        time: "11:45 AM",
        doctor: {
          name: "Dr. Sarah Chen",
          specialty: "Cardiology",
          avatar: "assets/dr_chen_muted.png",
          initials: "SC"
        },
        consultationType: "In-Person",
        typeIcon: "in-person",
        status: "Cancelled",
        statusClass: "cancelled",
        statusColor: "#EF4444",
        reason: "Rescheduled by patient",
        action: null,
        actionType: null,
        notes: null
      }
    ],
    doctorsList: [
      { id: "doc-1", name: "Dr. Sarah Chen", specialty: "Cardiology", avatar: "assets/dr_chen.png", initials: "SC" },
      { id: "doc-2", name: "Dr. Amit Patel", specialty: "Dermatology", avatar: "assets/dr_patel.png", initials: "AP" },
      { id: "doc-3", name: "Dr. Emily Jones", specialty: "General Practice", avatar: null, initials: "EJ" },
      { id: "doc-4", name: "Dr. Ananya Roy", specialty: "Internal Medicine", avatar: null, initials: "AR" }
    ],
    summary: {
      totalUpcoming: 2,
      scheduledCardiology: "26 June 2026, 10:30 AM (Video)",
      scheduledDermatology: "28 June 2026, 02:15 PM (In-Person)",
      telemetryReadiness: "Optimal: All 4 core telemetry vitals are within target envelopes for Dr. Sarah Chen's Cardiology review."
    }
  },

  // ==========================================
  // BILLING DASHBOARD DATA
  // Matching Billing Screen UI & Features (media_1795328142834_3f5d038a.png)
  // ==========================================
  billingDashboard: {
    userName: "Priya Sharma",
    notificationBanner: "Your health profile is up to date. Next check-up in 12 days.",
    upcomingAppointment: {
      doctorName: "Dr. Ananya Sharma",
      specialty: "Cardiology",
      dateTime: "26 June 2026 at 10:30 AM",
      status: "Confirmed"
    },
    recentLabResults: [
      {
        id: "lab-1",
        name: "Complete Blood Count",
        date: "20 June 2026",
        status: "Normal",
        statusColor: "#029C6B",
        badgeClass: "bg-[#EDFAF5] text-[#029C6B]",
        details: [
          { marker: "Hemoglobin", value: "13.8 g/dL", range: "12.0 - 15.5 g/dL", status: "Optimal" },
          { marker: "WBC Count", value: "6,800 /mcL", range: "4,500 - 11,000 /mcL", status: "Normal" },
          { marker: "Platelets", value: "240,000 /mcL", range: "150,000 - 450,000 /mcL", status: "Normal" },
          { marker: "RBC Count", value: "4.6 M/mcL", range: "4.2 - 5.4 M/mcL", status: "Normal" }
        ],
        notes: "Cellular morphology and differential leukocyte counts are within normal physiological thresholds."
      },
      {
        id: "lab-2",
        name: "Lipid Profile",
        date: "15 June 2026",
        status: "Review Needed",
        statusColor: "#D97706",
        badgeClass: "bg-amber-50 text-amber-700",
        details: [
          { marker: "Total Cholesterol", value: "215 mg/dL", range: "< 200 mg/dL", status: "Borderline High" },
          { marker: "LDL Cholesterol", value: "138 mg/dL", range: "< 100 mg/dL", status: "Elevated" },
          { marker: "HDL Cholesterol", value: "52 mg/dL", range: "> 50 mg/dL", status: "Protective / Normal" },
          { marker: "Triglycerides", value: "165 mg/dL", range: "< 150 mg/dL", status: "Borderline High" }
        ],
        notes: "Slight elevation in atherogenic LDL and triglycerides. Dietary lifestyle modulation and omega-3 supplementation recommended prior to pharmacological statin titration."
      }
    ],
    activeConditions: [
      { name: "Hypertension", status: "Controlled", managedBy: "Cardiology" },
      { name: "Vitamin D Deficiency", status: "Supplementing", managedBy: "General Practice" }
    ],
    billing: {
      outstandingBalance: 4500,
      formattedBalance: "Rs. 4,500",
      recentTransactions: [
        {
          id: "txn-1",
          description: "Consultation - Dr. Sharma",
          date: "20 June",
          amount: 1200,
          formattedAmount: "Rs. 1,200",
          status: "PAID",
          statusClass: "text-emerald-600 font-bold"
        },
        {
          id: "txn-2",
          description: "Lab Test - Metropolis",
          date: "15 June",
          amount: 3300,
          formattedAmount: "Rs. 3,300",
          status: "UNPAID",
          statusClass: "text-red-500 font-bold"
        }
      ]
    },
    metricsSummary: {
      healthScore: 85,
      riskLevel: "Low Risk",
      bmi: 22.4,
      bloodType: "O+",
      allergies: "Penicillin"
    }
  },

  // ==========================================
  // ACTIVITY LEVEL DASHBOARD DATA
  // Matching Activity Screen UI & Features (media_1795329800146_60b144d4.png)
  // ==========================================
  activityDashboard: {
    userName: "Ray",
    badgeInitials: "RS",
    dateRange: "12 Aug – 18 Aug, 2025",
    stats: {
      avgCalories: {
        value: "482",
        unit: "kcal",
        status: "Good",
        subtitle: "Past 7 Days"
      },
      highest: {
        value: "612",
        unit: "kcal",
        time: "On 16 Aug, 6:00 PM"
      },
      lowest: {
        value: "286",
        unit: "kcal",
        time: "On 13 Aug, 10:00 AM"
      }
    },
    trends: {
      activeTimeframe: "Daily",
      Daily: {
        labels: ["12 AM", "02 AM", "04 AM", "06 AM", "08 AM", "10 AM", "12 PM", "02 PM", "04 PM", "06 PM"],
        points: [
          { time: "12 AM", value: 60, dot: false },
          { time: "02 AM", value: 75, dot: false },
          { time: "04 AM", value: 120, dot: false },
          { time: "06 AM", value: 180, dot: true },
          { time: "08 AM", value: 310, dot: false },
          { time: "10 AM", value: 470, dot: true },
          { time: "12 PM", value: 380, dot: false },
          { time: "02 PM", value: 240, dot: true },
          { time: "04 PM", value: 390, dot: false },
          { time: "06 PM", value: 530, dot: true }
        ],
        values: [60, 75, 120, 180, 310, 470, 380, 240, 390, 530]
      },
      Hourly: {
        labels: ["12 PM", "01 PM", "02 PM", "03 PM", "04 PM", "05 PM", "06 PM", "07 PM", "08 PM", "09 PM"],
        points: [
          { time: "12 PM", value: 140, dot: false },
          { time: "01 PM", value: 180, dot: false },
          { time: "02 PM", value: 356, dot: true },
          { time: "03 PM", value: 280, dot: false },
          { time: "04 PM", value: 498, dot: true },
          { time: "05 PM", value: 410, dot: false },
          { time: "06 PM", value: 612, dot: true },
          { time: "07 PM", value: 520, dot: false },
          { time: "08 PM", value: 426, dot: true },
          { time: "09 PM", value: 340, dot: false }
        ],
        values: [140, 180, 356, 280, 498, 410, 612, 520, 426, 340]
      },
      Weekly: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        points: [
          { time: "Mon", value: 450, dot: true },
          { time: "Tue", value: 286, dot: true },
          { time: "Wed", value: 510, dot: true },
          { time: "Thu", value: 495, dot: true },
          { time: "Fri", value: 612, dot: true },
          { time: "Sat", value: 470, dot: true },
          { time: "Sun", value: 550, dot: true }
        ],
        values: [450, 286, 510, 495, 612, 470, 550]
      },
      Monthly: {
        labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
        points: [
          { time: "Week 1", value: 460, dot: true },
          { time: "Week 2", value: 482, dot: true },
          { time: "Week 3", value: 515, dot: true },
          { time: "Week 4", value: 490, dot: true }
        ],
        values: [460, 482, 515, 490]
      }
    },
    recentReadings: [
      { time: "10:00 PM", calories: 312, intensity: "Moderate", intensityDot: "bg-amber-400", dotColor: "#EAB308" },
      { time: "08:00 PM", calories: 426, intensity: "Active", intensityDot: "bg-[#029C6B]", dotColor: "#029C6B" },
      { time: "06:00 PM", calories: 612, intensity: "High", intensityDot: "bg-teal-700", dotColor: "#0F766E" },
      { time: "04:00 PM", calories: 498, intensity: "Active", intensityDot: "bg-[#029C6B]", dotColor: "#029C6B" },
      { time: "02:00 PM", calories: 356, intensity: "Moderate", intensityDot: "bg-amber-400", dotColor: "#EAB308" }
    ],
    extendedReadings: [
      { time: "12:00 PM", calories: 380, intensity: "Moderate", intensityDot: "bg-amber-400", dotColor: "#EAB308" },
      { time: "10:00 AM", calories: 470, intensity: "Active", intensityDot: "bg-[#029C6B]", dotColor: "#029C6B" },
      { time: "08:00 AM", calories: 310, intensity: "Moderate", intensityDot: "bg-amber-400", dotColor: "#EAB308" },
      { time: "06:00 AM", calories: 180, intensity: "Low", intensityDot: "bg-red-500", dotColor: "#EF4444" },
      { time: "04:00 AM", calories: 120, intensity: "Low", intensityDot: "bg-red-500", dotColor: "#EF4444" }
    ],
    insights: [
      "Your daily calorie burn is within a healthy range.",
      "Peak activity usually occurs in the evening.",
      "Try to maintain 30–40 mins of active movement daily.",
      "Higher activity days are linked to better sleep quality."
    ],
    tip: "Short walks after meals can help increase calorie burn and improve overall health.",
    intensityBreakdown: [
      { label: "High Activity", sub: "(>600 kcal) • 2 days", percentage: 22, color: "#0F766E" },
      { label: "Active", sub: "(400-600 kcal) • 3 days", percentage: 48, color: "#029C6B" },
      { label: "Moderate", sub: "(200-400 kcal) • 1 day", percentage: 24, color: "#EAB308" },
      { label: "Low", sub: "(<200 kcal) • 1 day", percentage: 6, color: "#EF4444" }
    ],
    goals: {
      currentCalories: 482,
      targetCalories: 500,
      percentage: 96,
      steps: "6,820",
      distance: "5.2 km",
      activeTime: "48 min"
    }
  },

  // ==========================================
  // CHAT & CLINICAL MESSAGING DATA
  // Matching Chat Screen UI & Features (media_1795349060992_43b45467.png)
  // ==========================================
  chatDashboard: {
    activeDoctorId: "doc-aditi",
    unreadTotal: 2,
    doctors: [
      {
        id: "doc-aditi",
        name: "Dr. Aditi Sharma",
        specialty: "Cardiology",
        subSpecialty: "Follow-up",
        avatar: "assets/dr_chen.png",
        initials: "AS",
        status: "Online",
        activeConsultation: "Consultation active — ends in 14:32",
        timerSeconds: 872,
        time: "10:42 AM",
        lastMessage: "Are you experiencing any side...",
        unread: true,
        unreadCount: 1,
        messages: [
          {
            id: "m-1",
            sender: "doctor",
            senderName: "DR. ADITI SHARMA",
            text: "Are you experiencing any side effects from the new medication dosage we started last week? Particularly looking for any unusual fatigue.",
            time: "10:35 AM",
            status: "delivered"
          },
          {
            id: "m-2",
            sender: "patient",
            senderName: "Priya Sharma",
            text: "Hi Doctor. No side effects that I've noticed. I did feel a bit tired on Monday, but it passed quickly. Should I schedule blood work?",
            time: "10:38 AM",
            status: "read"
          },
          {
            id: "m-3",
            sender: "doctor",
            senderName: "DR. ADITI SHARMA",
            text: "Fatigue can be a mild side effect initially. Yes, let's proceed with the standard CBC and Thyroid panel just to be thorough. I'll send the requisition forms to your portal now.",
            time: "10:40 AM",
            status: "delivered"
          },
          {
            id: "m-4",
            sender: "patient",
            senderName: "Priya Sharma",
            text: "Thank you, doctor. I'll get those ready for next week.",
            time: "10:42 AM",
            status: "read"
          }
        ],
        carePlan: {
          nextAppointment: {
            date: "Nov 15, 2024",
            time: "10:00 AM",
            title: "Blood Work Follow-up"
          },
          medications: [
            { name: "Rosuvastatin", dosage: "10mg • Daily", active: true },
            { name: "Metformin", dosage: "500mg • Twice Daily", active: true }
          ],
          healthTip: "Remember to take your thyroid medication on an empty stomach at least 30-60 minutes before breakfast."
        }
      },
      {
        id: "doc-vikram",
        name: "Dr. Vikram Rao",
        specialty: "General Practice",
        subSpecialty: "Routine Wellness",
        avatar: "assets/dr_patel.png",
        initials: "VR",
        status: "Offline",
        activeConsultation: null,
        time: "Yesterday",
        lastMessage: "Your lab results look completely normal.",
        unread: false,
        unreadCount: 0,
        messages: [
          {
            id: "mv-1",
            sender: "patient",
            senderName: "Priya Sharma",
            text: "Good morning Dr. Rao, just checking in regarding the blood chemistry results from Metropolis.",
            time: "Yesterday 09:15 AM",
            status: "read"
          },
          {
            id: "mv-2",
            sender: "doctor",
            senderName: "DR. VIKRAM RAO",
            text: "Your lab results look completely normal. Hemoglobin is solid at 13.8 g/dL and platelets are stable. Keep up the good work!",
            time: "Yesterday 11:30 AM",
            status: "delivered"
          }
        ],
        carePlan: {
          nextAppointment: {
            date: "Dec 02, 2024",
            time: "02:30 PM",
            title: "Biannual General Wellness Check"
          },
          medications: [
            { name: "Vitamin D3", dosage: "60,000 IU • Weekly", active: true },
            { name: "Multivitamin", dosage: "1 Tablet • Daily", active: true }
          ],
          healthTip: "Stay adequately hydrated with 2.5L water daily to support kidney filtration of metabolic byproducts."
        }
      },
      {
        id: "doc-neha",
        name: "Dr. Neha Kapoor",
        specialty: "Endocrinology",
        subSpecialty: "Thyroid & Metabolic",
        avatar: null,
        initials: "NK",
        status: "Online",
        activeConsultation: null,
        time: "Mon",
        lastMessage: "Prescription refilled. Should be at...",
        unread: false,
        unreadCount: 0,
        messages: [
          {
            id: "mn-1",
            sender: "patient",
            senderName: "Priya Sharma",
            text: "Hello Dr. Kapoor, I need to request a 90-day refill for my thyroid maintenance medication.",
            time: "Mon 02:10 PM",
            status: "read"
          },
          {
            id: "mn-2",
            sender: "doctor",
            senderName: "DR. NEHA KAPOOR",
            text: "Prescription refilled. Should be at your designated Apollo Pharmacy branch within 2 business hours.",
            time: "Mon 03:45 PM",
            status: "delivered"
          }
        ],
        carePlan: {
          nextAppointment: {
            date: "Jan 10, 2025",
            time: "11:15 AM",
            title: "Thyroid & TSH Metabolic Panel Review"
          },
          medications: [
            { name: "Levothyroxine", dosage: "50mcg • Daily", active: true }
          ],
          healthTip: "Never take calcium or iron supplements within 4 hours of your thyroid medication to prevent binding interactions."
        }
      }
    ]
  },

  // ==========================================
  // RECORDS & MEDICAL DOCUMENTS DATA
  // Matching My Documents Screen UI & Features (media_1795351542268_edeb7b19.png)
  // ==========================================
  recordsDashboard: {
    userName: "Ray",
    subtitle: "Your medical records in one place.",
    storage: {
      usedMB: 42.8,
      totalMB: 500,
      percentage: 9,
      percentageText: "9%"
    },
    activeFilter: "All",
    searchQuery: "",
    currentPage: 1,
    rowsPerPage: 5,
    viewMode: "list", // "list" or "grid"
    selectMode: false,
    selectedDocIds: [],
    categories: [
      "All",
      "Insurance",
      "Lab Result",
      "Discharge Summary",
      "Prescription",
      "Vaccination",
      "Other"
    ],
    uploadCurrentStep: 1,
    stagedUploads: [
      {
        id: "staged-1",
        title: "Blood_Test_Results_Q2.pdf",
        type: "pdf",
        size: "2.4 MB",
        sizeBytes: 2516582,
        status: "Ready to stage",
        category: "Lab Result",
        issuer: "Dr. Lal PathLabs Diagnostic"
      }
    ],
    documents: [
      {
        id: "doc-1",
        title: "Discharge_Clinical_Summary.pdf",
        type: "pdf",
        category: "Discharge Summary",
        badge: "Finalized",
        badgeClass: "pill-badge-mint",
        size: "1.4 MB",
        sizeBytes: 1468006,
        uploadDate: "26 June 2026",
        issuer: "Issued by Dr. Amit Sharma (Cardiology)",
        issuerIcon: "stethoscope",
        accessStatus: "Shared with Dr. Amit Sharma & 1 other",
        accessType: "shared",
        accessDoctors: ["Dr. Amit Sharma (Cardiology)", "Dr. Aditi Sharma (Cardiology)"],
        isPrivate: false,
        summary: "Inpatient Cardiology Care Unit discharge record. Patient Priya Sharma, 31 Yrs. Admitted for comprehensive cardiovascular telemetry and prophylactic arrhythmia evaluation. Baseline BP 118/75 mmHg, Sinus Rhythm regular. Discharged in stable condition with healthy lifestyle recommendations."
      },
      {
        id: "doc-2",
        title: "Blood_Test_Results_Q2.pdf",
        type: "pdf",
        category: "Lab Result",
        badge: "Reviewed",
        badgeClass: "pill-badge-slate",
        size: "2.8 MB",
        sizeBytes: 2936012,
        uploadDate: "18 June 2026",
        issuer: "Dr. Lal PathLabs Diagnostic",
        issuerIcon: "lab",
        accessStatus: "Private (Only you)",
        accessType: "private",
        accessDoctors: [],
        isPrivate: true,
        summary: "Pathology Diagnostic Report - Dr. Lal PathLabs. Complete Blood Count (CBC) & Comprehensive Metabolic Panel. Hemoglobin: 13.8 g/dL (Normal). WBC: 6,400 /mcL (Normal). Platelets: 245,000 /mcL (Normal). Fasting Blood Glucose: 92 mg/dL. HbA1c: 5.3%."
      },
      {
        id: "doc-3",
        title: "Insurance_Card_Front.jpeg",
        type: "jpeg",
        category: "Insurance",
        badge: "Active Policy",
        badgeClass: "pill-badge-mint",
        size: "840 KB",
        sizeBytes: 860160,
        uploadDate: "05 May 2026",
        issuer: "Star Health Premier Gold",
        issuerIcon: "shield",
        accessStatus: "Private (Only you)",
        accessType: "private",
        accessDoctors: [],
        isPrivate: true,
        summary: "Health Insurance ID Card - Star Health & Allied Insurance Co. Policy Holder: Priya Sharma. Policy No: SH-99201-GOLD-2026. Sum Insured: Rs. 15,00,000. Cashless Hospitalization Network Active across 14,000+ empanelled hospitals."
      },
      {
        id: "doc-4",
        title: "Discharge_Summary_CityHosp.pdf",
        type: "pdf",
        category: "Discharge Summary",
        badge: null,
        badgeClass: null,
        size: "3.1 MB",
        sizeBytes: 3250585,
        uploadDate: "14 April 2026",
        issuer: "City Hospital Inpatient Wing",
        issuerIcon: "hospital",
        accessStatus: "Shared with City Hospital Team",
        accessType: "shared",
        accessDoctors: ["City Hospital Inpatient Wing Medical Staff"],
        isPrivate: false,
        summary: "City Hospital Inpatient Clinical Discharge Record. Patient: Priya Sharma (ID: PRV-882-901). Procedure: Routine executive medical workup & continuous 24-hr vital signs assessment. Course in hospital uneventful. Vitals stable upon discharge."
      },
      {
        id: "doc-5",
        title: "Vaccination_Certificate_COVID.pdf",
        type: "pdf",
        category: "Vaccination",
        badge: "Verified Govt ID",
        badgeClass: "pill-badge-mint",
        size: "620 KB",
        sizeBytes: 634880,
        uploadDate: "10 January 2025",
        issuer: "CoWIN Vaccination Record",
        issuerIcon: "certificate",
        accessStatus: "Private (Only you)",
        accessType: "private",
        accessDoctors: [],
        isPrivate: true,
        summary: "Ministry of Health & Family Welfare, Govt. of India. Certificate for COVID-19 Vaccination (Precautionary Dose). Beneficiary: Priya Sharma. Dose 1: Covishield (Batch #48291). Dose 2: Covishield (Batch #59102). Precaution Dose: Completed. Status: Fully Vaccinated."
      },
      {
        id: "doc-6",
        title: "Prescription_DrChen_Cardio.pdf",
        type: "pdf",
        category: "Prescription",
        badge: "Active Rx",
        badgeClass: "pill-badge-mint",
        size: "480 KB",
        sizeBytes: 491520,
        uploadDate: "26 June 2026",
        issuer: "Dr. Sarah Chen (Cardiology)",
        issuerIcon: "prescription",
        accessStatus: "Shared with Dr. Sarah Chen",
        accessType: "shared",
        accessDoctors: ["Dr. Sarah Chen (Cardiology)"],
        isPrivate: false,
        summary: "Prescription Record: Rosuvastatin Calcium 10mg once daily at bedtime. Maintenance therapy for cardioprotective lipid management. Next follow-up in 90 days."
      },
      {
        id: "doc-7",
        title: "Lipid_Profile_Report_Metropolis.pdf",
        type: "pdf",
        category: "Lab Result",
        badge: "Review Needed",
        badgeClass: "pill-badge-amber",
        size: "1.9 MB",
        sizeBytes: 1992294,
        uploadDate: "15 June 2026",
        issuer: "Metropolis Healthcare Labs",
        issuerIcon: "lab",
        accessStatus: "Shared with Dr. Amit Sharma",
        accessType: "shared",
        accessDoctors: ["Dr. Amit Sharma (Cardiology)"],
        isPrivate: false,
        summary: "Metropolis Clinical Diagnostic Laboratory: Total Cholesterol: 198 mg/dL. Triglycerides: 142 mg/dL. HDL: 52 mg/dL. LDL: 138 mg/dL (Borderline elevated). Doctor review recommended."
      },
      {
        id: "doc-8",
        title: "ECG_Telemetry_Analysis_7Days.pdf",
        type: "pdf",
        category: "Lab Result",
        badge: "Steady Rhythm",
        badgeClass: "pill-badge-mint",
        size: "4.2 MB",
        sizeBytes: 4404019,
        uploadDate: "24 June 2026",
        issuer: "Prevntiv Telemetry Core",
        issuerIcon: "heart",
        accessStatus: "Shared with Dr. Amit Sharma & Dr. Sarah Chen",
        accessType: "shared",
        accessDoctors: ["Dr. Amit Sharma (Cardiology)", "Dr. Sarah Chen (Cardiology)"],
        isPrivate: false,
        summary: "Continuous 7-day ambulatory ECG & PPG telemetry report. Normal sinus rhythm maintained 99.4% of recorded duration. Resting heart rate 72 bpm. No clinically significant pauses or tachyarrhythmias."
      },
      {
        id: "doc-9",
        title: "Thyroid_Function_Test_Panel.pdf",
        type: "pdf",
        category: "Lab Result",
        badge: "Normal TSH",
        badgeClass: "pill-badge-mint",
        size: "1.1 MB",
        sizeBytes: 1153433,
        uploadDate: "12 May 2026",
        issuer: "SRL Diagnostics Center",
        issuerIcon: "lab",
        accessStatus: "Private (Only you)",
        accessType: "private",
        accessDoctors: [],
        isPrivate: true,
        summary: "Endocrine Laboratory Panel: TSH: 2.14 mIU/L (Euthyroid range 0.45 - 4.50). Free T4: 1.22 ng/dL. Free T3: 3.1 pg/mL. Thyroid antibodies negative."
      },
      {
        id: "doc-10",
        title: "Dermatology_Clinical_Notes.pdf",
        type: "pdf",
        category: "Other",
        badge: "Documented",
        badgeClass: "pill-badge-slate",
        size: "750 KB",
        sizeBytes: 768000,
        uploadDate: "28 April 2026",
        issuer: "Dr. Amit Patel (Dermatology)",
        issuerIcon: "hospital",
        accessStatus: "Shared with Dr. Amit Patel",
        accessType: "shared",
        accessDoctors: ["Dr. Amit Patel (Dermatology)"],
        isPrivate: false,
        summary: "Clinical assessment of transient contact dermatitis. Topical soothing emollient prescribed. Rash completely resolved upon 14-day follow up."
      },
      {
        id: "doc-11",
        title: "Health_Insurance_Claim_Receipt.pdf",
        type: "pdf",
        category: "Insurance",
        badge: "Reimbursed",
        badgeClass: "pill-badge-mint",
        size: "920 KB",
        sizeBytes: 942080,
        uploadDate: "16 April 2026",
        issuer: "Star Health TPA Desk",
        issuerIcon: "shield",
        accessStatus: "Private (Only you)",
        accessType: "private",
        accessDoctors: [],
        isPrivate: true,
        summary: "Settlement Voucher #CLM-883910. Cashless inpatient hospital claim settled directly with City Hospital for Rs. 48,500. Zero out-of-pocket patient copay."
      },
      {
        id: "doc-12",
        title: "Diet_Nutritional_Plan_Q2.pdf",
        type: "pdf",
        category: "Other",
        badge: "Active Plan",
        badgeClass: "pill-badge-mint",
        size: "1.6 MB",
        sizeBytes: 1677721,
        uploadDate: "02 March 2026",
        issuer: "Clinical Nutrition & Wellness Wing",
        issuerIcon: "document",
        accessStatus: "Shared with Dr. Amit Sharma",
        accessType: "shared",
        accessDoctors: ["Dr. Amit Sharma (Cardiology)"],
        isPrivate: false,
        summary: "Personalized Mediterranean cardioprotective dietary protocol: 1,800 kcal daily caloric target with high polyphenol intake, balanced plant proteins, and omega-3 fatty acid supplementation."
      }
    ],
    recentlyDeleted: [
      {
        id: "del-1",
        title: "Annual_Health_Checkup_2025.pdf",
        type: "pdf",
        category: "General Health",
        size: "3.2 MB",
        sizeBytes: 3355443,
        deletedDate: "12 July 2026",
        daysLeft: 27,
        iconColor: "rose",
        issuer: "Max Healthcare",
        summary: "Annual executive health checkup panel including vitals, ECG and lipid profiling."
      },
      {
        id: "del-2",
        title: "Prescription_Cardiology_May2026.pdf",
        type: "pdf",
        category: "Prescription",
        size: "820 KB",
        sizeBytes: 839680,
        deletedDate: "08 July 2026",
        daysLeft: 23,
        iconColor: "blue",
        issuer: "Dr. Amit Sharma (Cardiology)",
        summary: "Hypertension medication dosage titration and maintenance plan."
      }
    ],
    accessEntities: [
      {
        id: "access-1",
        name: "Dr. Amit Sharma",
        role: "Cardiologist • City Heart Institute",
        scope: "Only what I choose",
        expiry: "Expires in 30 days",
        isExpiringSoon: false,
        iconType: "doctor",
        accessSince: "12 June 2026",
        accessMode: "granular",
        duration: "30 days",
        categories: {
          documents: { name: "Documents", state: "checked", count: "5 documents" },
          labReports: { name: "Lab Reports", state: "partial", count: "2 of 4 reports" },
          prescriptions: { name: "Prescriptions", state: "checked", count: "All prescriptions" },
          appointments: { name: "Appointments", state: "checked", count: "All appointments" },
          clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Vitals & diagnoses only" }
        }
      },
      {
        id: "access-2",
        name: "Metro General Hospital",
        role: "Hospital Network & Emergency Care",
        scope: "4 of 12 records",
        expiry: "No expiry",
        isExpiringSoon: false,
        iconType: "hospital",
        accessSince: "05 March 2026",
        accessMode: "granular",
        duration: "No expiry",
        categories: {
          documents: { name: "Documents", state: "checked", count: "4 documents" },
          labReports: { name: "Lab Reports", state: "checked", count: "All 4 reports" },
          prescriptions: { name: "Prescriptions", state: "unchecked", count: "0 prescriptions" },
          appointments: { name: "Appointments", state: "checked", count: "Inpatient appointments" },
          clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Emergency telemetry" }
        }
      },
      {
        id: "access-3",
        name: "Dr. Kavita Patel",
        role: "Endocrinologist • Private Practice",
        scope: "2 of 12 records",
        expiry: "Expires in 7 days",
        isExpiringSoon: true,
        iconType: "doctor",
        accessSince: "18 May 2026",
        accessMode: "granular",
        duration: "7 days",
        categories: {
          documents: { name: "Documents", state: "partial", count: "2 documents" },
          labReports: { name: "Lab Reports", state: "checked", count: "Diabetes & lipid panels" },
          prescriptions: { name: "Prescriptions", state: "checked", count: "Metformin only" },
          appointments: { name: "Appointments", state: "unchecked", count: "None" },
          clinicalProfile: { name: "Clinical Profile", state: "checked", count: "Blood glucose only" }
        }
      }
    ],
    pendingAccessRequests: [
      {
        id: "req-1",
        name: "Dr. Rohan Verma",
        role: "Orthopedics, City Spine Center",
        date: "26 June 2026",
        wants: "Lab Reports, Prescriptions",
        quote: "Reviewing spine MRI and prior medication history ahead of consultation",
        iconType: "doctor"
      },
      {
        id: "req-2",
        name: "Apollo Diagnostics",
        role: "Jubilee Hills Branch",
        date: "24 June 2026",
        wants: "Lab Reports, Prescriptions",
        quote: "Requisition verification for scheduled comprehensive diagnostic workup",
        iconType: "clinic"
      }
    ],
    doctorAccessList: [
      {
        doctorId: "doc-amit",
        name: "Dr. Amit Sharma",
        specialty: "Cardiology",
        avatar: "assets/dr_chen.png",
        sharedDocsCount: 4,
        status: "Active Access",
        canEdit: false
      },
      {
        doctorId: "doc-hospital",
        name: "City Hospital Inpatient Team",
        specialty: "Inpatient Clinical Ward",
        avatar: null,
        sharedDocsCount: 2,
        status: "Active Access",
        canEdit: false
      },
      {
        doctorId: "doc-sarah",
        name: "Dr. Sarah Chen",
        specialty: "Cardiology",
        avatar: "assets/dr_chen_muted.png",
        sharedDocsCount: 2,
        status: "Active Access",
        canEdit: false
      },
      {
        doctorId: "doc-aditi",
        name: "Dr. Aditi Sharma",
        specialty: "Cardiology",
        avatar: "assets/dr_chen.png",
        sharedDocsCount: 1,
        status: "Active Access",
        canEdit: false
      },
      {
        doctorId: "doc-patel",
        name: "Dr. Amit Patel",
        specialty: "Dermatology",
        avatar: "assets/dr_patel.png",
        sharedDocsCount: 1,
        status: "Active Access",
        canEdit: false
      }
    ]
  }
};
