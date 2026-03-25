const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve the frontend files (index.html, styles.css, script.js)
app.use(express.static(path.join(__dirname)));

// We simulate an ESP8266 or real hardware sending data to this backend.
// In a real project, you would receive MQTT messages or HTTP POSTs here
// and forward them via WebSocket to the frontend.

io.on('connection', (socket) => {
    console.log(`🔌 Dashboard frontend connected: ${socket.id}`);

    // Hardware Simulation loop running on BACKEND instead of frontend
    const interval = setInterval(() => {
        const payload = {
            distance: 100 + Math.floor(Math.random() * 50),
            motion: (0.8 + Math.random() * 1.2).toFixed(1),
            heartrate: 68 + Math.floor(Math.random() * 14),
            temperature: (36.2 + Math.random() * 0.8).toFixed(1),
            lat: 12.9716 + (Math.random() - 0.5) * 0.001,
            lng: 77.5946 + (Math.random() - 0.5) * 0.001
        };
        // Emit fresh real-time sensor data from backend to frontend
        socket.emit('sensor_data', payload);
    }, 1200);

    // Listen for manual actions from frontend
    socket.on('control_action', (actionType) => {
        console.log(`⚠️ Received manual override: ${actionType}`);
        
        // Example: if hardware gets an off-switch signal, we stop data
        if (actionType === 'disconnect') {
            console.log('Simulating offline state...');
        }
    });

    socket.on('disconnect', () => {
        console.log(`❌ Dashboard frontend disconnected: ${socket.id}`);
        clearInterval(interval);
    });
});

const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`🚀 Smart Safety Helmet Backend Online`);
    console.log(`👉 Access Local:     http://localhost:${PORT}`);
    console.log(`👉 Access Network:   (Check your IPv4 like 192.168.x.x):${PORT}`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
});
