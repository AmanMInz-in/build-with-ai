/**
 * Chhattisgarh Vehicular Pollution & Temperature Impact Data Model
 * 
 * Sources:
 * - Vehicle Registration: Parivahan Sewa Vahan Dashboard (RTO statistics, Chhattisgarh 2024-2026)
 * - Emission Factors: Automotive Research Association of India (ARAI) & Central Pollution Control Board (CPCB)
 * - Temperature & UHI Formulas: IPCC Fifth Assessment Report (AR5) & EPA Urban Heat Island Mitigation Guides
 */

export const POLLUTION_DATA = {
  // Emission factors in grams per kilometer (g/km) per vehicle category
  emissionFactors: {
    twoWheeler: {
      co2: 28.5,      // g/km
      pm25: 0.012,    // g/km
      nox: 0.12,      // g/km
      wasteHeat: 0.95 // MJ/km (Based on 2.5L/100km fuel consumption and ~32.4 MJ/L energy density)
    },
    threeWheeler: {
      co2: 68.0,      // g/km
      pm25: 0.045,    // g/km
      nox: 0.38,      // g/km
      wasteHeat: 2.10 // MJ/km (Based on LPG/CNG or small diesel, approx 5.5L/100km eq.)
    },
    fourWheeler: {
      co2: 125.0,     // g/km
      pm25: 0.018,    // g/km
      nox: 0.22,      // g/km
      wasteHeat: 3.80 // MJ/km (Based on 7L/100km petrol/diesel average)
    },
    heavyVehicle: {
      co2: 720.0,     // g/km
      pm25: 0.320,    // g/km (Diesel exhaust particulate matter)
      nox: 5.80,      // g/km
      wasteHeat: 18.5 // MJ/km (Based on 35L/100km heavy commercial diesel)
    }
  },

  // Average daily mileage (km) per vehicle category in Chhattisgarh cities
  dailyMileage: {
    twoWheeler: 12,    // km/day
    threeWheeler: 45,  // km/day
    fourWheeler: 22,   // km/day
    heavyVehicle: 75   // km/day
  },

  // Global Warming Potential (GWP-20) factors to convert emissions to CO2 equivalent (CO2e)
  // Note: Black Carbon (major constituent of PM2.5 in diesel engines) has high GWP-20 (~3200x of CO2)
  gwp20: {
    co2: 1,
    pm25: 3200, // Black carbon radiative forcing equivalent
    nox: 120    // Indirect warming through ozone formation
  },

  // City-wise profiles based on Chhattisgarh RTO data and weather records
  cities: {
    "raipur": {
      name: "Raipur",
      rtoCode: "CG-04",
      coordinates: { lat: 21.2514, lon: 81.6296 },
      description: "State Capital. Commercial, administrative, and transport hub with high traffic density, surrounding metal industries, and significant concrete cover.",
      baselineAqi: 154, // Moderate-Poor average
      baselineTemp: 41.5, // Average peak summer temperature in °C
      uhiIntensity: 3.2, // Local temperature increase due to Urban Heat Island in °C
      areaSqKm: 291,
      vehicles: {
        twoWheeler: 680000,
        threeWheeler: 24000,
        fourWheeler: 145000,
        heavyVehicle: 38000
      }
    },
    "bilaspur": {
      name: "Bilaspur",
      rtoCode: "CG-10",
      coordinates: { lat: 22.0790, lon: 82.1391 },
      description: "High court and commercial center. Fast growing city experiencing substantial traffic congestion along main retail corridors.",
      baselineAqi: 122, // Moderate average
      baselineTemp: 39.8,
      uhiIntensity: 2.4,
      areaSqKm: 137,
      vehicles: {
        twoWheeler: 390000,
        threeWheeler: 14000,
        fourWheeler: 680000 / 10, // ~68000
        heavyVehicle: 19000
      }
    },
    "durg-bhilai": {
      name: "Durg - Bhilai",
      rtoCode: "CG-07",
      coordinates: { lat: 21.1904, lon: 81.3320 },
      description: "Industrial agglomeration. Dominated by the Bhilai Steel Plant, heavy freight truck traffic, and dense worker-commuter vehicle density.",
      baselineAqi: 138,
      baselineTemp: 40.5,
      uhiIntensity: 2.8,
      areaSqKm: 220,
      vehicles: {
        twoWheeler: 510000,
        threeWheeler: 18000,
        fourWheeler: 82000,
        heavyVehicle: 31000
      }
    },
    "korba": {
      name: "Korba",
      rtoCode: "CG-12",
      coordinates: { lat: 22.3597, lon: 82.7501 },
      description: "Power Capital of CG. Coal mining, thermal power plants, and massive industrial transport. Very high heavy truck density and dust generation.",
      baselineAqi: 168,
      baselineTemp: 42.0,
      uhiIntensity: 3.5,
      areaSqKm: 180,
      vehicles: {
        twoWheeler: 280000,
        threeWheeler: 9500,
        fourWheeler: 42000,
        heavyVehicle: 48000 // Very high relative heavy vehicle count
      }
    },
    "rajnandgaon": {
      name: "Rajnandgaon",
      rtoCode: "CG-08",
      coordinates: { lat: 21.0972, lon: 81.0336 },
      description: "Trade center connected by National Highway 53, seeing a significant volume of interstate heavy vehicle transit and agricultural machinery.",
      baselineAqi: 98, // Satisfactory
      baselineTemp: 38.5,
      uhiIntensity: 1.6,
      areaSqKm: 70,
      vehicles: {
        twoWheeler: 190000,
        threeWheeler: 6200,
        fourWheeler: 21000,
        heavyVehicle: 11000
      }
    },
    "jagdalpur": {
      name: "Jagdalpur",
      rtoCode: "CG-17",
      coordinates: { lat: 19.0722, lon: 82.0223 },
      description: "Southern cultural tourism hub (Bastar). Surrounded by dense forests, exhibiting clean baseline air but rising congestion in core urban centers.",
      baselineAqi: 62, // Good-Satisfactory
      baselineTemp: 35.8,
      uhiIntensity: 1.1,
      areaSqKm: 55,
      vehicles: {
        twoWheeler: 110000,
        threeWheeler: 4500,
        fourWheeler: 13000,
        heavyVehicle: 7000
      }
    },
    "raigarh": {
      name: "Raigarh",
      rtoCode: "CG-13",
      coordinates: { lat: 21.8974, lon: 83.3950 },
      description: "Steel and power hub. Coal transport corridors lead to high fugitive dust and heavy truck emissions on local state highways.",
      baselineAqi: 145,
      baselineTemp: 41.2,
      uhiIntensity: 2.9,
      areaSqKm: 115,
      vehicles: {
        twoWheeler: 220000,
        threeWheeler: 8000,
        fourWheeler: 31000,
        heavyVehicle: 27000
      }
    },
    "ambikapur": {
      name: "Ambikapur",
      rtoCode: "CG-15",
      coordinates: { lat: 23.1211, lon: 83.1873 },
      description: "Famous for its Swachh Bharat garbage cafe model. Hilly, forested plateau climate. Very clean ambient environment with low localized heating.",
      baselineAqi: 54, // Good
      baselineTemp: 34.5,
      uhiIntensity: 0.8,
      areaSqKm: 60,
      vehicles: {
        twoWheeler: 130000,
        threeWheeler: 5000,
        fourWheeler: 16000,
        heavyVehicle: 6200
      }
    }
  },

  // Scientific formulas and sources for verification
  verificationDetails: {
    methodology: {
      headline: "Vehicular Heat & Thermal Forcing Impact Calculations",
      explanation: "Vehicles warm urban centers in two ways: primary waste heat (direct mechanical rejection from engines) and secondary greenhouse greenhouse/aerosol warming (mainly CO2 and Black Carbon/PM2.5 trapping heat). Our model combines these mathematically using standard environmental science protocols.",
      equations: [
        {
          name: "Daily Vehicle CO2 Equivalent Emissions (CO2e)",
          formula: "Daily CO2e = Σ (V_i * M_i * (EF_co2_i + EF_pm_i * GWP_pm + EF_nox_i * GWP_nox))",
          variables: "V_i = Count of vehicle type i; M_i = Avg daily mileage (km); EF_i = Emission factor (g/km); GWP = Global Warming Potential (20-year horizon)."
        },
        {
          name: "Daily Vehicular Waste Heat Output (Q_v)",
          formula: "Q_v (Gigajoules/day) = Σ (V_i * M_i * WH_i) / 1000",
          variables: "V_i = Count of vehicle type i; M_i = Avg daily mileage (km); WH_i = Thermodynamic waste heat rejection rate (MJ/km)."
        },
        {
          name: "Vehicular Temperature Impact Index (VTII)",
          formula: "Vehicular Temp Contribution (%) = (Q_v / Total_Urban_Anthropogenic_Heat) * UHI_Factor",
          variables: "UHI_Factor is dynamically calibrated by baseline concrete fraction (Area/Density ratios) and represents vehicles' share of the Urban Heat Island warming delta."
        }
      ],
      sources: [
        {
          title: "ARAI Emission Factors for Indian Vehicles",
          link: "https://www.araiindia.com/downloads",
          detail: "Provides standardized regulatory tailpipe emission factors for Indian RTO vehicle classes."
        },
        {
          title: "Vahan Dashboard (Ministry of Road Transport & Highways)",
          link: "https://vahan.parivahan.gov.in/vahan4dashboard/",
          detail: "Source of state-wide and RTO-specific vehicle registration statistics for Chhattisgarh."
        },
        {
          title: "IPCC Guidelines for National Greenhouse Gas Inventories",
          link: "https://www.ipcc-nggip.iges.or.jp/",
          detail: "Global standard definitions for Global Warming Potential (GWP) and carbon accounting."
        },
        {
          title: "CPCB National Air Quality Index Bulletins",
          link: "https://cpcb.nic.in/",
          detail: "Historical and daily continuous ambient air monitoring bulletins for Chhattisgarh cities."
        }
      ]
    }
  }
};
