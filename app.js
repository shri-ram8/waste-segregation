// ─── Firebase Config ─────────────────────────────────────────────────
const firebaseConfig = {
  apiKey:      "AIzaSyDxiTuekXYlxkPhgL0GLzbEDXtHatth7es",       // ← Replace with yours
  authDomain:  "waste-segregation-bcb66.firebaseapp.com",
  databaseURL: "https://waste-segregation-bcb66-default-rtdb.firebaseio.com",
  projectId:   "waste-segregation-bcb66",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// ─── State ───────────────────────────────────────────────────────────
let totalDetections = 0;
let wetCount        = 0;
let dryCount        = 0;
let lastWasteType   = "None";

// ─── DOM Refs ─────────────────────────────────────────────────────────
const connDot      = document.getElementById('connDot');
const connLabel    = document.getElementById('connLabel');
const lastUpdate   = document.getElementById('lastUpdate');

const irCard       = document.getElementById('irCard');
const irIcon       = document.getElementById('irIcon');
const irStatusEl   = document.getElementById('irStatus');
const pulseRing    = document.getElementById('pulseRing');

const wasteCard    = document.getElementById('wasteCard');
const wasteSymbol  = document.getElementById('wasteSymbol');
const wasteTypeEl  = document.getElementById('wasteType');
const wasteSub     = document.getElementById('wasteSub');
const wasteBarFill = document.getElementById('wasteBarFill');

const servoNeedle  = document.getElementById('servoNeedle');
const servoAngleEl = document.getElementById('servoAngle');

const logList      = document.getElementById('logList');
const totalEl      = document.getElementById('totalDetections');
const wetEl        = document.getElementById('wetCount');
const dryEl        = document.getElementById('dryCount');

// ─── Firebase Listener ────────────────────────────────────────────────
db.ref('/waste').on('value', (snap) => {
  const data = snap.val();
  if (!data) return;

  setConnected(true);
  updateTimestamp();

  updateIR(data.irStatus   || 'No Object');
  updateWaste(data.wasteType  || 'None');
  updateServo(data.servoAngle ?? 90);

}, (err) => {
  console.error('Firebase error:', err);
  setConnected(false);
});

// ─── Update Functions ─────────────────────────────────────────────────

function updateIR(status) {
  irStatusEl.textContent = status;
  const detected = status === 'Object Detected';
  irCard.classList.toggle('active', detected);
  pulseRing.classList.toggle('active', detected);
  irIcon.textContent = detected ? '◉' : '◎';
}

function updateWaste(type) {
  wasteTypeEl.textContent = type;

  // Track stats on new detection
  if (type !== 'None' && type !== lastWasteType) {
    if (type === 'Wet') {
      wetCount++;
      totalDetections++;
      addLog('Wet waste detected → Servo to 0°', 'wet');
    } else if (type === 'Dry') {
      dryCount++;
      totalDetections++;
      addLog('Dry waste detected → Servo to 180°', 'dry');
    }
    updateStats();
  }
  if (type === 'None' && lastWasteType !== 'None') {
    addLog('Servo reset to home position (90°)', 'reset');
  }
  lastWasteType = type;

  // Visual updates
  if (type === 'Wet') {
    wasteSymbol.textContent  = '💧';
    wasteSub.textContent     = 'Biodegradable / Organic';
    wasteBarFill.style.width = '100%';
    wasteBarFill.style.background = 'var(--wet)';
    wasteCard.style.borderColor   = 'rgba(56,189,248,0.3)';
    wasteTypeEl.style.color       = 'var(--wet)';
  } else if (type === 'Dry') {
    wasteSymbol.textContent  = '🗑️';
    wasteSub.textContent     = 'Non-biodegradable / Recyclable';
    wasteBarFill.style.width = '100%';
    wasteBarFill.style.background = 'var(--dry)';
    wasteCard.style.borderColor   = 'rgba(251,146,60,0.3)';
    wasteTypeEl.style.color       = 'var(--dry)';
  } else {
    wasteSymbol.textContent  = '?';
    wasteSub.textContent     = 'Awaiting detection';
    wasteBarFill.style.width = '0%';
    wasteCard.style.borderColor   = 'var(--border)';
    wasteTypeEl.style.color       = 'var(--text)';
  }
}

function updateServo(angle) {
  servoAngleEl.textContent = angle;
  // Convert 0–180° to needle rotation: 0°=-90deg, 90°=0deg, 180°=+90deg
  const rotation = angle - 90;
  servoNeedle.style.transform = `rotate(${rotation}deg)`;
}

// ─── Helpers ──────────────────────────────────────────────────────────

function setConnected(ok) {
  connDot.className   = 'conn-dot ' + (ok ? 'connected' : 'error');
  connLabel.textContent = ok ? 'Connected' : 'Disconnected';
}

function updateTimestamp() {
  const now = new Date();
  lastUpdate.textContent = 'Last update: ' + now.toLocaleTimeString();
}

function addLog(msg, type) {
  // Remove empty placeholder
  const empty = logList.querySelector('.log-empty');
  if (empty) empty.remove();

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  entry.innerHTML = `
    <span class="log-time">${time}</span>
    <span class="log-dot ${type}"></span>
    <span class="log-msg">${msg}</span>
  `;
  logList.prepend(entry);

  // Keep max 50 entries
  const entries = logList.querySelectorAll('.log-entry');
  if (entries.length > 50) entries[entries.length - 1].remove();
}

function updateStats() {
  totalEl.textContent = totalDetections;
  wetEl.textContent   = wetCount;
  dryEl.textContent   = dryCount;
}

function clearLog() {
  logList.innerHTML = '<div class="log-empty">Log cleared.</div>';
}
