import { POLLUTION_DATA } from './data.js';

/**
 * CG EcoPulse - Dashboard Logic and Environmental Simulator
 */

document.addEventListener("DOMContentLoaded", () => {
  // --- DOM Elements ---
  const cityTitle = document.getElementById("city-title");
  const cityRto = document.getElementById("city-rto");
  const cityDesc = document.getElementById("city-desc");
  
  const aqiValue = document.getElementById("aqi-value");
  const aqiStatus = document.getElementById("aqi-status");
  const aqiTimestamp = document.getElementById("aqi-timestamp");
  
  const tempValue = document.getElementById("temp-value");
  const heatValue = document.getElementById("heat-value");
  const carbonValue = document.getElementById("carbon-value");
  
  // Slider values
  const valEvTransition = document.getElementById("val-ev-transition");
  const valGreenCover = document.getElementById("val-green-cover");
  const valTrafficReduction = document.getElementById("val-traffic-reduction");
  
  // Sliders
  const sliderEvTransition = document.getElementById("slider-ev-transition");
  const sliderGreenCover = document.getElementById("slider-green-cover");
  const sliderTrafficReduction = document.getElementById("slider-traffic-reduction");
  
  // Projections
  const simulationImpactBadge = document.getElementById("simulation-impact-badge");
  const projCarbonMitigated = document.getElementById("proj-carbon-mitigated");
  const projTempValue = document.getElementById("proj-temp-value");
  
  // Lists
  const vehicleBreakdownList = document.getElementById("vehicle-breakdown-list");
  const verificationMathContent = document.getElementById("verification-math-content");
  const verificationSourcesContent = document.getElementById("verification-sources-content");
  
  // Controls
  const btnResetSimulator = document.getElementById("btn-reset-simulator");
  const btnApiConfig = document.getElementById("btn-api-config");
  
  // Modal Elements
  const modalApi = document.getElementById("modal-api");
  const btnModalClose = document.getElementById("btn-modal-close");
  const selectApiProvider = document.getElementById("api-provider");
  const inputApiToken = document.getElementById("api-token");
  const btnApiClear = document.getElementById("btn-api-clear");
  const btnApiSave = document.getElementById("btn-api-save");

  // --- State Variables ---
  let selectedCityKey = "raipur";
  let simEv = 0;           // 0 to 100%
  let simGreen = 0;        // 0 to 30%
  let simTraffic = 0;      // -50 to 20%
  
  let chartEmissions = null;
  let chartTempContribution = null;

  // Local Storage for API credentials
  let apiProvider = localStorage.getItem("cg_eco_api_provider") || "waqi";
  let apiToken = localStorage.getItem("cg_eco_api_token") || "";

  // Set initial modal values
  selectApiProvider.value = apiProvider;
  inputApiToken.value = apiToken;

  // --- Initializers ---
  function init() {
    setupMapListeners();
    setupSimulatorListeners();
    setupTabListeners();
    setupModalListeners();
    renderScientificTabs();
    
    // Set default active map node visually
    document.querySelectorAll(".map-city-node").forEach(node => {
      node.classList.remove("active");
    });
    const defaultNode = document.getElementById(`node-${selectedCityKey}`);
    if (defaultNode) defaultNode.classList.add("active");

    updateDashboard();
  }

  // --- Map Event Handlers ---
  function setupMapListeners() {
    document.querySelectorAll(".map-city-node").forEach(node => {
      node.addEventListener("click", () => {
        // Toggle active visual states
        document.querySelectorAll(".map-city-node").forEach(n => n.classList.remove("active"));
        node.classList.add("active");
        
        // Update selection state
        selectedCityKey = node.getAttribute("data-city");
        updateDashboard();
      });
    });
  }

  // --- Simulator Event Handlers ---
  function setupSimulatorListeners() {
    sliderEvTransition.addEventListener("input", (e) => {
      simEv = parseInt(e.target.value);
      valEvTransition.textContent = `${simEv}%`;
      recalculateSimulation();
    });

    sliderGreenCover.addEventListener("input", (e) => {
      simGreen = parseInt(e.target.value);
      valGreenCover.textContent = `+${simGreen}%`;
      recalculateSimulation();
    });

    sliderTrafficReduction.addEventListener("input", (e) => {
      simTraffic = parseInt(e.target.value);
      let text = "Normal";
      if (simTraffic < 0) {
        text = `-${Math.abs(simTraffic)}%`;
      } else if (simTraffic > 0) {
        text = `+${simTraffic}%`;
      }
      valTrafficReduction.textContent = text;
      recalculateSimulation();
    });

    btnResetSimulator.addEventListener("click", () => {
      resetSimulator();
    });
  }

  function resetSimulator() {
    simEv = 0;
    simGreen = 0;
    simTraffic = 0;
    
    sliderEvTransition.value = 0;
    sliderGreenCover.value = 0;
    sliderTrafficReduction.value = 0;
    
    valEvTransition.textContent = "0%";
    valGreenCover.textContent = "+0%";
    valTrafficReduction.textContent = "Normal";
    
    recalculateSimulation();
  }

  // --- Modal Event Handlers ---
  function setupModalListeners() {
    btnApiConfig.addEventListener("click", () => {
      modalApi.classList.add("active");
    });

    btnModalClose.addEventListener("click", () => {
      modalApi.classList.remove("active");
    });

    // Close on clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === modalApi) {
        modalApi.classList.remove("active");
      }
    });

    btnApiSave.addEventListener("click", () => {
      apiProvider = selectApiProvider.value;
      apiToken = inputApiToken.value.trim();
      
      localStorage.setItem("cg_eco_api_provider", apiProvider);
      localStorage.setItem("cg_eco_api_token", apiToken);
      
      modalApi.classList.remove("active");
      updateDashboard(); // Re-trigger live fetch if token is added
    });

    btnApiClear.addEventListener("click", () => {
      apiToken = "";
      inputApiToken.value = "";
      localStorage.removeItem("cg_eco_api_token");
      modalApi.classList.remove("active");
      updateDashboard();
    });
  }

  // --- Tab Layout Handlers ---
  function setupTabListeners() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const parent = btn.parentElement;
        parent.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        
        const targetTab = btn.getAttribute("data-tab");
        
        // Support both chart and verification panels
        const container = parent.parentElement;
        container.querySelectorAll(".tab-content").forEach(content => {
          content.classList.remove("active");
        });
        
        const contentNode = container.querySelector(`#${targetTab}`);
        if (contentNode) contentNode.classList.add("active");
      });
    });
  }

  // --- Main Update Flow ---
  function updateDashboard() {
    const city = POLLUTION_DATA.cities[selectedCityKey];
    if (!city) return;

    // 1. Text Details
    cityTitle.textContent = city.name;
    cityRto.textContent = `RTO: ${city.rtoCode}`;
    cityDesc.textContent = city.description;

    // 2. Air Quality Info (Attempt Live Query if token exists)
    fetchLiveAQI(city);

    // 3. Render Vehicle composition list
    renderVehicleList(city);

    // 4. Calculate simulated states
    recalculateSimulation();
  }

  // --- Live API Fetching (WAQI/OpenAQ) ---
  function fetchLiveAQI(city) {
    if (!apiToken) {
      // Fallback to offline baselines
      updateAqiUI(city.baselineAqi, true);
      return;
    }

    aqiTimestamp.textContent = "Connecting API...";
    
    const lat = city.coordinates.lat;
    const lon = city.coordinates.lon;

    if (apiProvider === "waqi") {
      const url = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${apiToken}`;
      fetch(url)
        .then(response => response.json())
        .then(data => {
          if (data.status === "ok") {
            const apiVal = parseInt(data.data.aqi);
            updateAqiUI(apiVal, false);
            aqiTimestamp.textContent = `Live: ${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
          } else {
            throw new Error(data.data || "Invalid token / request error");
          }
        })
        .catch(err => {
          console.warn("WAQI Fetch error, falling back to database: ", err);
          updateAqiUI(city.baselineAqi, true);
        });
    } else if (apiProvider === "openaq") {
      // Fetch latest measurements near coordinates within 25km radius
      const url = `https://api.openaq.org/v2/latest?coordinates=${lat},${lon}&radius=25000&limit=10`;
      fetch(url, {
        headers: {
          'X-API-Key': apiToken
        }
      })
        .then(response => response.json())
        .then(data => {
          if (data.results && data.results.length > 0) {
            // Locate pm25 parameter, map to approximate AQI
            let pm25Val = null;
            for (let result of data.results) {
              const measurement = result.measurements.find(m => m.parameter === "pm25");
              if (measurement) {
                pm25Val = measurement.value;
                break;
              }
            }
            if (pm25Val !== null) {
              const simulatedAqi = calculateAqiFromPm25(pm25Val);
              updateAqiUI(simulatedAqi, false);
              aqiTimestamp.textContent = `Live: OpenAQ`;
            } else {
              throw new Error("No PM2.5 measurements found nearby");
            }
          } else {
            throw new Error("No measurements returned near coordinates");
          }
        })
        .catch(err => {
          console.warn("OpenAQ Fetch error, falling back to database: ", err);
          updateAqiUI(city.baselineAqi, true);
        });
    }
  }

  // Linear interpolation to convert PM2.5 (ug/m3) to standard Indian AQI
  function calculateAqiFromPm25(pm) {
    if (pm <= 30) return Math.round((pm / 30) * 50);
    if (pm <= 60) return Math.round(50 + ((pm - 30) / 30) * 50);
    if (pm <= 90) return Math.round(100 + ((pm - 60) / 30) * 100);
    if (pm <= 120) return Math.round(200 + ((pm - 90) / 30) * 100);
    if (pm <= 250) return Math.round(300 + ((pm - 120) / 130) * 100);
    return Math.round(400 + ((pm - 250) / 100) * 100);
  }

  function updateAqiUI(val, isBaseline) {
    aqiValue.textContent = val;
    aqiValue.className = "card-value";
    
    if (val <= 50) {
      aqiStatus.textContent = "Good";
      aqiStatus.className = "aqi-good";
      aqiValue.classList.add("aqi-good");
    } else if (val <= 100) {
      aqiStatus.textContent = "Satisfactory";
      aqiStatus.className = "aqi-good";
      aqiValue.classList.add("aqi-good");
    } else if (val <= 200) {
      aqiStatus.textContent = "Moderate";
      aqiStatus.className = "aqi-moderate";
      aqiValue.classList.add("aqi-moderate");
    } else if (val <= 300) {
      aqiStatus.textContent = "Poor";
      aqiStatus.className = "aqi-poor";
      aqiValue.classList.add("aqi-poor");
    } else {
      aqiStatus.textContent = "Severe";
      aqiStatus.className = "aqi-severe";
      aqiValue.classList.add("aqi-severe");
    }

    if (isBaseline) {
      aqiTimestamp.textContent = "Baseline Avg";
    }
  }

  // --- Vehicle Listing UI ---
  function renderVehicleList(city) {
    vehicleBreakdownList.innerHTML = "";
    
    const categories = [
      { key: "twoWheeler", name: "Two Wheelers (Scooters/Bikes)", icon: "🛵" },
      { key: "threeWheeler", name: "Three Wheelers (Auto-rickshaws)", icon: "🛺" },
      { key: "fourWheeler", name: "Four Wheelers (Cars/SUVs)", icon: "🚗" },
      { key: "heavyVehicle", name: "Heavy Duty (Buses/Commercial Trucks)", icon: "🚛" }
    ];

    categories.forEach(cat => {
      const count = city.vehicles[cat.key];
      const factor = POLLUTION_DATA.emissionFactors[cat.key];
      const mileage = POLLUTION_DATA.dailyMileage[cat.key];
      const gwp = POLLUTION_DATA.gwp20;

      // Calculate daily CO2e for this category
      const co2eGramsPerKm = factor.co2 + (factor.pm25 * gwp.pm25) + (factor.nox * gwp.nox);
      const totalCo2eTons = (count * mileage * co2eGramsPerKm) / 1000000;

      const item = document.createElement("div");
      item.className = "vehicle-item";
      item.innerHTML = `
        <div class="vehicle-meta">
          <div class="vehicle-icon">${cat.icon}</div>
          <div>
            <div class="vehicle-name">${cat.name}</div>
            <div class="vehicle-count-sub">${count.toLocaleString()} Registered Vehicles</div>
          </div>
        </div>
        <div class="vehicle-stats">
          <div class="vehicle-stat-primary">${totalCo2eTons.toFixed(1)} Tons CO₂e/d</div>
          <div class="vehicle-stat-secondary">${(factor.pm25 * count * mileage / 1000).toFixed(1)} kg PM2.5/d</div>
        </div>
      `;
      vehicleBreakdownList.appendChild(item);
    });
  }

  // --- Environmental Calculation Engine ---
  function recalculateSimulation() {
    const city = POLLUTION_DATA.cities[selectedCityKey];
    if (!city) return;

    const emissionFactors = POLLUTION_DATA.emissionFactors;
    const dailyMileage = POLLUTION_DATA.dailyMileage;
    const gwp = POLLUTION_DATA.gwp20;

    let baseTotalCo2e = 0;
    let simTotalCo2e = 0;

    let baseTotalHeat = 0;   // In MJ
    let simTotalHeat = 0;   // In MJ

    let baseTotalPm25 = 0;  // In grams
    let simTotalPm25 = 0;  // In grams

    // Calculate baseline and simulated parameters vehicle-by-vehicle
    const keys = ["twoWheeler", "threeWheeler", "fourWheeler", "heavyVehicle"];
    
    keys.forEach(key => {
      const count = city.vehicles[key];
      const mileage = dailyMileage[key];
      const factors = emissionFactors[key];

      // Base rates
      const co2eFactor = factors.co2 + (factors.pm25 * gwp.pm25) + (factors.nox * gwp.nox);
      const dailyCo2e = (count * mileage * co2eFactor); // grams
      const dailyHeat = (count * mileage * factors.wasteHeat); // MJ
      const dailyPm25 = (count * mileage * factors.pm25); // grams

      baseTotalCo2e += dailyCo2e;
      baseTotalHeat += dailyHeat;
      baseTotalPm25 += dailyPm25;

      // Simulation factors
      let evFactor = 0;
      if (key === "twoWheeler" || key === "fourWheeler") {
        evFactor = simEv / 100;
      } else if (key === "threeWheeler") {
        evFactor = (simEv / 100) * 0.5; // Slow transition rate for public autos
      }
      
      const trafficFactor = 1 + (simTraffic / 100);

      // EVs reduce direct exhaust emissions to 0, and waste heat is reduced to 25% of combustion baseline
      const simCountCombustion = count * (1 - evFactor) * trafficFactor;
      const simCountEV = count * evFactor * trafficFactor;

      // Simulated Emissions & Heat
      const simCo2e = (simCountCombustion * mileage * co2eFactor); // EV tailpipe is zero
      const simPm25 = (simCountCombustion * mileage * factors.pm25); // EV tailpipe is zero
      
      const simHeatCombustion = simCountCombustion * mileage * factors.wasteHeat;
      const simHeatEV = simCountEV * mileage * (factors.wasteHeat * 0.25); // 75% reduction in mechanical heat
      const simHeat = simHeatCombustion + simHeatEV;

      simTotalCo2e += simCo2e;
      simTotalHeat += simHeat;
      simTotalPm25 += simPm25;
    });

    // Convert values
    // grams to Metric Tons
    const baseCo2eTons = baseTotalCo2e / 1000000;
    const simCo2eTons = simTotalCo2e / 1000000;
    const mitigatedCo2eTons = baseCo2eTons - simCo2eTons;

    // MJ to TJ (Terajoules)
    const baseHeatTj = baseTotalHeat / 1000000;
    const simHeatTj = simTotalHeat / 1000000;

    // Calculate UHI Warming Delta Simulation
    // Vehicles account for 25% of baseline UHI local warmth. The rest is asphalt, building density, lack of vegetation.
    const baselineUHI = city.uhiIntensity;
    
    // Scale vehicular warmth contribution in proportion to simulated waste heat
    const baseVehicularUhiShare = baselineUHI * 0.25;
    const simVehicularUhiShare = baseVehicularUhiShare * (simTotalHeat / baseTotalHeat);

    // Baseline concrete/asphalt structures share (constant 75% of baseline UHI)
    const baselineStructuralUhiShare = baselineUHI * 0.75;
    
    // Planting green forest cover mitigates total UHI impact (-0.08°C per 1% canopy coverage increase)
    const greenMitigation = simGreen * 0.08;

    // Total Simulated UHI
    const simUHI = Math.max(0, baselineStructuralUhiShare + simVehicularUhiShare - greenMitigation);
    const tempMitigation = baselineUHI - simUHI;

    // Projected summer temperature
    const simPeakTemp = city.baselineTemp - baselineUHI + simUHI;

    // Update UI Cards
    carbonValue.innerHTML = `${Math.round(simCo2eTons).toLocaleString()}<span class="card-unit">T/d</span>`;
    heatValue.innerHTML = `${simHeatTj.toFixed(2)}<span class="card-unit">TJ/d</span>`;
    tempValue.innerHTML = `+${simUHI.toFixed(1)}<span class="card-unit">°C</span>`;

    // Update Live Simulator widget values
    projCarbonMitigated.textContent = `${mitigatedCo2eTons.toFixed(1)} T/day`;
    projTempValue.textContent = `${simPeakTemp.toFixed(2)} °C`;
    
    if (tempMitigation > 0) {
      simulationImpactBadge.className = "impact-badge impact-badge-good";
      simulationImpactBadge.textContent = `-${tempMitigation.toFixed(2)}°C`;
    } else {
      simulationImpactBadge.className = "impact-badge impact-badge-severe";
      simulationImpactBadge.textContent = `-0.00°C`;
    }

    // Refresh charts
    updateCharts(city, baseCo2eTons, simCo2eTons, baselineUHI, simUHI, baseTotalHeat, simTotalHeat);
  }

  // --- Dynamic Charts Rendering ---
  function updateCharts(city, baseCo2, simCo2, baseUhi, simUhi, baseHeat, simHeat) {
    // 1. Chart Emissions (Comparison between baseline and policy scenario)
    if (chartEmissions) {
      chartEmissions.data.datasets[0].data = [baseCo2, simCo2];
      chartEmissions.update();
    } else {
      const ctx = document.getElementById("chartEmissions").getContext("2d");
      chartEmissions = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Baseline Scenario', 'Policy Scenario'],
          datasets: [{
            label: 'Total Vehicular CO₂e (Tons/Day)',
            data: [baseCo2, simCo2],
            backgroundColor: [
              'rgba(255, 61, 0, 0.45)', // Severe Coral
              'rgba(0, 230, 118, 0.45)'  // Neon Mint Green
            ],
            borderColor: [
              '#FF3D00',
              '#00E676'
            ],
            borderWidth: 1.5,
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              titleFont: { family: 'Outfit' },
              bodyFont: { family: 'Outfit' }
            }
          },
          scales: {
            y: {
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#A0AEC0', font: { family: 'Outfit' } }
            },
            x: {
              grid: { display: false },
              ticks: { color: '#F7FAFC', font: { family: 'Outfit', weight: 'bold' } }
            }
          }
        }
      });
    }

    // 2. Chart Temperature Impact (Stacked UHI components comparison)
    // Components: Structural (75% constant), Vehicular (25% scales down), Green mitigation (subtracted)
    const baseVehicular = baseUhi * 0.25;
    const baseStructural = baseUhi * 0.75;
    
    const simVehicular = baseVehicular * (simHeat / baseHeat);
    const simStructural = baseStructural;
    const simMitigation = simGreen * 0.08;

    if (chartTempContribution) {
      chartTempContribution.data.datasets[0].data = [baseStructural, simStructural];
      chartTempContribution.data.datasets[1].data = [baseVehicular, simVehicular];
      chartTempContribution.data.datasets[2].data = [0, -simMitigation];
      chartTempContribution.update();
    } else {
      const ctx = document.getElementById("chartTempContribution").getContext("2d");
      chartTempContribution = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: ['Baseline UHI', 'Simulated UHI'],
          datasets: [
            {
              label: 'Concrete & Roads Heat absorption (°C)',
              data: [baseStructural, simStructural],
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              borderColor: 'rgba(255, 255, 255, 0.3)',
              borderWidth: 1,
              borderRadius: 4
            },
            {
              label: 'Tailpipe Mechanical Heat (°C)',
              data: [baseVehicular, simVehicular],
              backgroundColor: 'rgba(0, 229, 255, 0.4)',
              borderColor: '#00E5FF',
              borderWidth: 1,
              borderRadius: 4
            },
            {
              label: 'Green Canopy Evapotranspiration cooling (°C)',
              data: [0, -simMitigation],
              backgroundColor: 'rgba(0, 230, 118, 0.3)',
              borderColor: '#00E676',
              borderWidth: 1,
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#F7FAFC',
                font: { family: 'Outfit', size: 9 },
                boxWidth: 12
              }
            },
            tooltip: {
              titleFont: { family: 'Outfit' },
              bodyFont: { family: 'Outfit' }
            }
          },
          scales: {
            y: {
              stacked: true,
              grid: { color: 'rgba(255, 255, 255, 0.05)' },
              ticks: { color: '#A0AEC0', font: { family: 'Outfit' } }
            },
            x: {
              stacked: true,
              grid: { display: false },
              ticks: { color: '#F7FAFC', font: { family: 'Outfit', weight: 'bold' } }
            }
          }
        }
      });
    }
  }

  // --- Scientific Verification Rendering ---
  function renderScientificTabs() {
    const details = POLLUTION_DATA.verificationDetails.methodology;
    
    // Equations tab injection
    verificationMathContent.innerHTML = `
      <div style="font-size: 0.95rem; font-weight: 600; color: #fff; margin-bottom: 0.5rem;">
        ${details.headline}
      </div>
      <p class="slider-subtitle" style="margin-bottom: 1.25rem;">
        ${details.explanation}
      </p>
    `;

    details.equations.forEach(eq => {
      const card = document.createElement("div");
      card.className = "equation-card";
      card.innerHTML = `
        <div class="equation-name">${eq.name}</div>
        <div class="equation-formula">${eq.formula}</div>
        <div class="equation-vars">${eq.variables}</div>
      `;
      verificationMathContent.appendChild(card);
    });

    // Verification Links / Audit tab injection
    verificationSourcesContent.innerHTML = "";
    details.sources.forEach(src => {
      const card = document.createElement("div");
      card.className = "source-card";
      card.innerHTML = `
        <div>
          <div class="source-title">${src.title}</div>
          <div class="source-desc">${src.detail}</div>
        </div>
        <a class="source-link" href="${src.link}" target="_blank">
          Audit Source Portal <span>↗</span>
        </a>
      `;
      verificationSourcesContent.appendChild(card);
    });
  }

  // Launch initial execution
  init();
});
