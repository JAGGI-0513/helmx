/**
 * ═══════════════════════════════════════════════════════════════
 * Smart Safety Helmet — IoT Dashboard Logic
 * Integrations: Firebase Realtime Database + Local WebSockets
 * Features: Neon UI updates, Risk Score, Tilt Angle, Leaflet Map
 * ═══════════════════════════════════════════════════════════════
 */

// ── Configuration ──
const CONFIG = {
    MAX_DATA_POINTS: 25,
    UPDATE_INTERVAL: 1200,
    MAX_ALERTS: 8,
    DEFAULT_LAT: 12.9716,
    DEFAULT_LNG: 77.5946,
    SAFE_ZONE_RADIUS: 300,
};

// ── State ──
const state = {
    distanceData: [],
    tiltData: [],
    heartrateData: [],
    timeLabels: [],
    chart: null,
    map: null,
    marker: null,
    safeCircle: null,
    isConnected: true,
    riskScore: 0
};

// ── SPA View Navigation ──
function switchView(viewId, navElement = null) {
    // Hide all views
    document.querySelectorAll('.view-section').forEach(view => {
        view.classList.remove('active');
    });
    
    // Show selected view
    const targetView = document.getElementById(viewId);
    if (targetView) targetView.classList.add('active');

    // Update active state on sidebar links
    if (navElement) {
        document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
            link.classList.remove('active');
        });
        navElement.classList.add('active');
    } else {
        // Fallback if clicked from a generic button
        document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
            link.classList.remove('active');
            if(link.getAttribute('onclick') && link.getAttribute('onclick').includes(viewId)) {
                link.classList.add('active');
            }
        });
    }

    // Trigger map resize if Dashboard or Geofence view is shown
    if (viewId === 'view-dashboard' && state.map) {
        setTimeout(() => state.map.invalidateSize(), 150);
    }
}

// ── FIREBASE CONFIGURATION (Placeholder for User) ──
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase (Only if API key is provided)
let db = null;
try {
    if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
        firebase.initializeApp(firebaseConfig);
        db = firebase.database();
        console.log("🔥 Firebase initialized.");
    }
} catch (e) {
    console.log("Firebase not configured. Using WebSocket simulation fallback.");
}

// ── Clock ──
function updateClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const el = document.getElementById('current-time');
    if (el) el.textContent = timeStr;
}

// ── CHART.JS ──
function initChart() {
    const ctx = document.getElementById('sensorChart').getContext('2d');

    const cyanGradient = ctx.createLinearGradient(0, 0, 0, 300);
    cyanGradient.addColorStop(0, 'rgba(6, 182, 212, 0.4)');
    cyanGradient.addColorStop(1, 'rgba(6, 182, 212, 0.0)');

    const purpleGradient = ctx.createLinearGradient(0, 0, 0, 300);
    purpleGradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
    purpleGradient.addColorStop(1, 'rgba(139, 92, 246, 0.0)');

    const redGradient = ctx.createLinearGradient(0, 0, 0, 300);
    redGradient.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
    redGradient.addColorStop(1, 'rgba(239, 68, 68, 0.0)');

    state.chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: state.timeLabels,
            datasets: [
                {
                    label: 'Distance (cm)',
                    data: state.distanceData,
                    borderColor: '#06b6d4',
                    backgroundColor: cyanGradient,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: '#06b6d4'
                },
                {
                    label: 'Tilt Angle (°)',
                    data: state.tiltData,
                    borderColor: '#8b5cf6',
                    backgroundColor: purpleGradient,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: '#8b5cf6',
                    yAxisID: 'y1'
                },
                {
                    label: 'Heart Rate (bpm)',
                    data: state.heartrateData,
                    borderColor: '#ef4444',
                    backgroundColor: redGradient,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: '#ef4444',
                    yAxisID: 'y2'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
                y: { min: 0, max: 200, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                y1: { position: 'right', min: 0, max: 90, display: false },
                y2: { display: false, min: 50, max: 150 },
                x: { ticks: { color: '#94a3b8', font: { size: 10 } }, grid: { display:false } }
            },
            plugins: { legend: { display: false } }
        }
    });
}

function pushChartData(distance, tilt, heartrate) {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    state.timeLabels.push(timeStr);
    state.distanceData.push(distance);
    state.tiltData.push(tilt);
    state.heartrateData.push(heartrate);

    while (state.timeLabels.length > CONFIG.MAX_DATA_POINTS) {
        state.timeLabels.shift();
        state.distanceData.shift();
        state.tiltData.shift();
        state.heartrateData.shift();
    }
    state.chart.update('none');
}

// ── LEAFLET MAP ──
function initMap() {
    const mapContainer = document.getElementById('map-container');
    if (!mapContainer) return;

    state.map = L.map('map-container', { zoomControl: false, attributionControl: false }).setView([CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LNG], 16);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(state.map);

    state.safeCircle = L.circle([CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LNG], {
        color: '#22c55e', fillColor: '#22c55e', fillOpacity: 0.1, radius: CONFIG.SAFE_ZONE_RADIUS, weight: 1.5, dashArray: '6, 4'
    }).addTo(state.map);

    const workerIcon = L.divIcon({
        html: `<div style="width:16px; height:16px; background:#06b6d4; border-radius:50%; box-shadow:0 0 15px #06b6d4; border: 2px solid #fff;"></div>`,
        className: 'worker-marker'
    });

    state.marker = L.marker([CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LNG], { icon: workerIcon }).addTo(state.map);
}

function updateMapPosition(lat, lng) {
    if (!state.marker || !state.map) return;
    state.marker.setLatLng([lat, lng]);
    document.getElementById('val-gps').textContent = `Lat: ${lat.toFixed(4)}, Long: ${lng.toFixed(4)}`;
    document.getElementById('val-gps-short').textContent = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
}

// ── ALERTS & STATUS ──
function displayAlert(message, type) {
    const container = document.getElementById('alerts-container');
    const emptyState = document.getElementById('alerts-empty');
    if (emptyState) emptyState.style.display = 'none';

    const alertEl = document.createElement('div');
    const timestamp = new Date().toLocaleTimeString();

    alertEl.className = `alert alert-${type}`;
    alertEl.innerHTML = `<div class="alert-content"><span>${message}</span></div><span class="alert-time">${timestamp}</span>`;
    
    // Add Neon borders dynamically in JS just in case
    if (type === 'danger') alertEl.style.borderLeft = '4px solid #ef4444';
    if (type === 'warning') alertEl.style.borderLeft = '4px solid #f59e0b';
    if (type === 'info') alertEl.style.borderLeft = '4px solid #06b6d4';

    container.prepend(alertEl);
    while (container.children.length > CONFIG.MAX_ALERTS) { container.removeChild(container.lastChild); }
}

function clearAlerts() {
    const container = document.getElementById('alerts-container');
    const emptyState = document.getElementById('alerts-empty');
    container.innerHTML = '';
    if (emptyState) emptyState.style.display = 'flex';
}

function updateCard(cardId, statusClass, value) {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.className = `status-card glass-panel status-${statusClass}`;
    
    const valueEl = card.querySelector('.card-value');
    if (valueEl) {
        valueEl.textContent = value;
        if (statusClass === 'danger') valueEl.style.color = '#ef4444';
        else if (statusClass === 'warning') valueEl.style.color = '#f59e0b';
        else valueEl.style.color = '#22c55e';
    }
}

function updateRiskScore(tilt, heartrate) {
    // Basic Algo: Normal tilt < 15. Fast heartrate adds risk.
    let score = 5; 
    if (tilt > 45) score += 60; // Major fall risk
    else if (tilt > 20) score += 20;

    if (heartrate > 100) score += 30; // Stress
    else if (heartrate < 60) score += 40; // Fatigue/Drowsy

    score = Math.min(100, Math.max(0, score));
    state.riskScore = score;

    const riskEl = document.getElementById('status-risk');
    const card = document.getElementById('card-risk');
    riskEl.textContent = `${score} / 100`;

    if (score >= 70) {
        riskEl.className = 'card-value risk-high';
        card.className = 'status-card glass-panel status-danger';
    } else if (score >= 40) {
        riskEl.className = 'card-value risk-med';
        card.className = 'status-card glass-panel status-warning';
    } else {
        riskEl.className = 'card-value risk-low';
        card.className = 'status-card glass-panel status-safe';
    }
}

// ── SIMULATION EVENTS ──
function simulateEvent(eventType) {
    switch (eventType) {
        case 'fall':
            updateCard('card-helmet', 'danger', 'Fall Detected');
            displayAlert('Fall Detected 🚨 Emergency response initiated!', 'danger');
            document.getElementById('val-tilt').textContent = '85.4'; // Severe tilt
            updateRiskScore(85, 110);
            break;
        case 'fatigue':
            updateCard('card-fatigue', 'warning', 'Drowsy');
            displayAlert('Fatigue Warning ⚠️ Worker requires immediate rest.', 'warning');
            document.getElementById('val-heartrate').textContent = '55'; // Low HR
            updateRiskScore(5, 55);
            break;
        case 'zone':
            updateCard('card-zone', 'danger', 'Unsafe');
            displayAlert('Unsafe Zone 🚫 Evacuate restricted area!', 'danger');
            updateMapPosition(CONFIG.DEFAULT_LAT + 0.005, CONFIG.DEFAULT_LNG + 0.004);
            document.getElementById('zone-status-text').innerHTML = '<i class="fas fa-radiation"></i> HAZARD ZONE';
            document.getElementById('zone-status-text').style.color = '#ef4444';
            if (state.safeCircle) state.safeCircle.setStyle({ color: '#ef4444', fillColor: '#ef4444' });
            updateRiskScore(10, 115); // Stress up
            break;
        case 'reset':
            updateCard('card-helmet', 'safe', 'Safe');
            updateCard('card-fatigue', 'safe', 'Normal');
            updateCard('card-zone', 'safe', 'Safe Zone');
            updateMapPosition(CONFIG.DEFAULT_LAT, CONFIG.DEFAULT_LNG);
            document.getElementById('zone-status-text').innerHTML = '<i class="fas fa-shield-halved"></i> Within Safe Zone';
            document.getElementById('zone-status-text').style.color = '#22c55e';
            if (state.safeCircle) state.safeCircle.setStyle({ color: '#22c55e', fillColor: '#22c55e' });
            displayAlert('System Reset ✅ Normal operations resumed.', 'info');
            updateRiskScore(5, 75);
            break;
    }
}

// ── DATA INGESTION (Firebase & WebSockets) ──
function processIncomingData(data) {
    if (!state.isConnected) return;
    
    // Assuming data object from DB/Socket: { distance, tilt, heartrate, lat, lng }
    document.getElementById('val-distance').textContent = data.distance;
    document.getElementById('val-tilt').textContent = data.tilt || (Math.random() * 10).toFixed(1); // 'tilt' mapping
    document.getElementById('val-heartrate').textContent = data.heartrate;

    pushChartData(data.distance, parseFloat(data.tilt || 5), data.heartrate);
    updateMapPosition(data.lat, data.lng);
    updateRiskScore(data.tilt || 5, data.heartrate);

    // Pulse System Status Dot
    const dot = document.querySelector('.live-dot');
    if (dot) {
        dot.style.transform = 'scale(1.5)';
        setTimeout(() => dot.style.transform = 'scale(1)', 300);
    }
}

function startRealTimeStreams() {
    // 🔥 Firebase Implementation
    if (db) {
        console.log("Listening to Firebase Nodes...");
        const sensorRef = db.ref('SensorsData');
        sensorRef.on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) processIncomingData(data);
        });
        
        // Listen for alert triggers pushed from hardware
        const alertRef = db.ref('Alerts');
        alertRef.on('child_added', (snapshot) => {
            const alert = snapshot.val();
            displayAlert(alert.message, alert.type);
        });
    } 
    // WebSocket / Local Simulation Fallback
    else {
        if (typeof io !== 'undefined') {
            const socket = io();
            socket.on('connect', () => { document.getElementById('system-status-text').textContent = 'SOCKET ONLINE'; });
            socket.on('sensor_data', (data) => {
                // Map the old 'motion' data to 'tilt' for backwards compatibility with the current server.js
                const tiltAngle = data.motion ? (data.motion * 10).toFixed(1) : (Math.random() * 10).toFixed(1);
                data.tilt = tiltAngle;
                processIncomingData(data);
            });
        }
    }
}

// ── INIT ──
window.addEventListener('DOMContentLoaded', () => {
    updateClock();
    setInterval(updateClock, 1000);
    initChart();
    initMap();

    displayAlert('System Initialized 🛡️ Establishing connections...', 'info');
    setTimeout(() => {
        startRealTimeStreams();
        displayAlert('Connected to Data Stream 📡', 'safe');
    }, 1200);
});
