/**
 * SmartWash Pro - Main Logic
 */

// --- State Management ---
const AppState = {
    currentView: 'dashboard',
    selectedMachine: 'Samsung',
    cameraStream: null,
    apiKey: localStorage.getItem('openai_api_key') || ''
};

// --- DOM Elements ---
const views = {
    dashboard: document.getElementById('dashboardView'),
    camera: document.getElementById('cameraView'),
    result: document.getElementById('resultView'),
    settings: document.getElementById('settingsView')
};

const elements = {
    machineSelect: document.getElementById('machineBrand'),
    startScanBtn: document.getElementById('startScanBtn'),
    closeCameraBtn: document.getElementById('closeCameraBtn'),
    captureBtn: document.getElementById('captureBtn'),
    video: document.getElementById('cameraFeed'),
    canvas: document.getElementById('captureCanvas'),

    // Result Card Elements
    scanThumbnail: document.getElementById('scanThumbnail'),
    recProgram: document.getElementById('recProgram'),
    recTemp: document.getElementById('recTemp'),
    recSpin: document.getElementById('recSpin'),
    warningsSection: document.getElementById('warningsSection'),
    warningText: document.getElementById('warningText'),
    fabricType: document.getElementById('fabricType'),

    closeResultBtn: document.getElementById('closeResultBtn'),
    newScanBtn: document.getElementById('newScanBtn'),
    saveScanBtn: document.getElementById('saveScanBtn'),

    // Settings
    settingsBtn: document.getElementById('settingsBtn'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    apiKeyInput: document.getElementById('apiKeyInput')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    // Splash Screen
    setTimeout(() => {
        document.getElementById('splashScreen').classList.add('hidden');
    }, 2000);

    initListeners();
    loadPreferences();
    loadHistory();
});

// --- History Logic ---
let scanHistory = JSON.parse(localStorage.getItem('scanHistory') || '[]');

function saveCurrentScan(data) {
    const scanItem = {
        id: Date.now(),
        date: new Date().toLocaleDateString('he-IL'),
        ...data
    };

    scanHistory.unshift(scanItem); // Add to beginning
    if (scanHistory.length > 10) scanHistory.pop(); // Limit to 10

    localStorage.setItem('scanHistory', JSON.stringify(scanHistory));
    loadHistory();
    alert('נשמר בארון בהצלחה! 🧺');
}

function loadHistory() {
    const listEl = document.getElementById('recentScansList');
    if (!listEl) return;

    if (scanHistory.length === 0) {
        listEl.innerHTML = '<div class="empty-state">בינתיים הכל כאן נקי... 🧹</div>';
        return;
    }

    listEl.innerHTML = '';
    scanHistory.forEach(item => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.style.cssText = `
            margin: 5px;
            padding: 10px;
            background: rgba(255,255,255,0.5);
            border-radius: 12px;
            min-width: 120px;
            text-align: center;
            border: 1px solid rgba(0,0,0,0.05);
        `;
        div.innerHTML = `
            <div style="font-size: 1.5rem; margin-bottom:5px;">👕</div>
            <div style="font-weight:bold; font-size:0.9rem;">${item.program}</div>
            <div style="font-size:0.8rem; color:#666;">${item.temp}°C</div>
        `;
        listEl.appendChild(div);
    });

    // Make wrapper scrollable horizontally
    listEl.style.display = 'flex';
    listEl.style.overflowX = 'auto';
    listEl.style.justifyContent = 'flex-start';
}

function initListeners() {
    // Machine Selection
    elements.machineSelect.addEventListener('change', (e) => {
        AppState.selectedMachine = e.target.value;
        savePreferences();
    });

    // Navigation
    elements.startScanBtn.addEventListener('click', startCamera);
    elements.closeCameraBtn.addEventListener('click', stopCamera);

    elements.captureBtn.addEventListener('click', captureAndProcess);

    elements.closeResultBtn.addEventListener('click', () => switchView('dashboard'));
    elements.newScanBtn.addEventListener('click', () => switchView('dashboard'));
    elements.saveScanBtn.addEventListener('click', () => {
        // Collect current data from UI
        const data = {
            program: elements.recProgram.innerText,
            temp: elements.recTemp.innerText.replace('°C', ''),
            spin: elements.recSpin.innerText.replace(' RPM', '')
        };

        saveCurrentScan(data);
        switchView('dashboard');
    });

    // Settings
    elements.settingsBtn.addEventListener('click', () => {
        elements.apiKeyInput.value = AppState.apiKey;
        switchView('settings');
    });
    elements.closeSettingsBtn.addEventListener('click', () => switchView('dashboard'));
    elements.saveSettingsBtn.addEventListener('click', () => {
        AppState.apiKey = elements.apiKeyInput.value.trim();
        localStorage.setItem('openai_api_key', AppState.apiKey);
        alert('הגדרות נשמרו');
        switchView('dashboard');
    });
}

function loadPreferences() {
    const storedMachine = localStorage.getItem('selected_machine');
    if (storedMachine) {
        AppState.selectedMachine = storedMachine;
        elements.machineSelect.value = storedMachine;
    }
}

function savePreferences() {
    localStorage.setItem('selected_machine', AppState.selectedMachine);
}

// --- View Mgmt ---
function switchView(viewName) {
    // Hide all
    Object.values(views).forEach(el => {
        if (el) el.classList.remove('active');
    });

    // Show target
    if (views[viewName]) {
        views[viewName].classList.add('active');
        AppState.currentView = viewName;
    }
}

// --- Camera Logic ---
async function startCamera() {
    switchView('camera');
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment' // Back camera preference
            }
        });
        AppState.cameraStream = stream;
        elements.video.srcObject = stream;
    } catch (err) {
        console.error("Camera Error:", err);
        alert("לא ניתן לגשת למצלמה. אנא בדוק הרשאות.");
        switchView('dashboard');
    }
}

function stopCamera() {
    if (AppState.cameraStream) {
        AppState.cameraStream.getTracks().forEach(track => track.stop());
        AppState.cameraStream = null;
    }
    switchView('dashboard');
}

// --- Image Processing & API ---
function captureAndProcess() {
    if (!elements.video.srcObject) return;

    // Draw to canvas
    const ctx = elements.canvas.getContext('2d');
    elements.canvas.width = elements.video.videoWidth;
    elements.canvas.height = elements.video.videoHeight;
    ctx.drawImage(elements.video, 0, 0);

    // Get Base64
    const imageData = elements.canvas.toDataURL('image/jpeg', 0.8);

    // Show thumbnail
    elements.scanThumbnail.src = imageData;

    stopCamera();
    showFakeLoading();

    if (AppState.apiKey) {
        sendToOpenAI(imageData);
    } else {
        // Fallback to simulation if no key
        console.log("No API Key, using simulation");
        setTimeout(() => simulateAIResponse(), 1500);
    }
}

function showFakeLoading() {
    switchView('result');
    elements.recProgram.innerText = "מפענח...";
    elements.recTemp.innerText = "--";
    elements.recSpin.innerText = "--";
    elements.fabricType.innerText = "--";
    elements.warningsSection.classList.add('hidden');
}

async function sendToOpenAI(base64Image) {
    try {
        const base64Content = base64Image.split(',')[1]; // Remove data:image/jpeg;base64, prefix

        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${AppState.apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o",
                messages: [
                    {
                        role: "system",
                        content: `You are a laundry expert AI. Analyze the laundry label in the image. 
                        Return a pure JSON object (no markdown) with this structure:
                        {
                            "fabric": "string (e.g. 100% Cotton)",
                            "temp": number (max temperature in Celsius),
                            "spin": number (max spin speed or 0 if no spin),
                            "warnings": "string (brief warning in Hebrew if needed, or null)",
                            "program_hint": "string (e.g. Cotton, Synthetic, Delicate, Hand Wash)"
                        }
                        If you cannot read the label, return null for fields.`
                    },
                    {
                        role: "user",
                        content: [
                            { type: "text", text: "Analyze this label." },
                            { type: "image_url", image_url: { url: `data:image/jpeg;base64,${base64Content}` } }
                        ]
                    }
                ],
                max_tokens: 300
            })
        });

        const data = await response.json();

        if (data.error) {
            throw new Error(data.error.message);
        }

        const aiContent = data.choices[0].message.content;
        // Clean markdown if present
        const jsonStr = aiContent.replace(/```json/g, '').replace(/```/g, '').trim();
        const result = JSON.parse(jsonStr);

        displayResult(result);

    } catch (error) {
        console.error("OpenAI API Error:", error);
        alert("שגיאה בפענוח: " + error.message);
        // Fallback or Error State
        elements.recProgram.innerText = "שגיאה";
    }
}

function displayResult(data) {
    // Map AI result to machine specific
    const mappedProgram = mapProgramToMachine(data.program_hint, AppState.selectedMachine);

    elements.fabricType.innerText = data.fabric || "לא זוהה";
    elements.recProgram.innerText = mappedProgram;
    elements.recTemp.innerText = (data.temp ? data.temp + "°C" : "--");
    elements.recSpin.innerText = (data.spin !== null ? data.spin + " RPM" : "--");

    if (data.warnings) {
        elements.warningsSection.classList.remove('hidden');
        elements.warningText.innerText = data.warnings;
    } else {
        elements.warningsSection.classList.add('hidden');
    }
}

function mapProgramToMachine(programHint, machineBrand) {
    // Simple Mapping Logic
    // In a real app, this would be a more complex lookup table

    if (!programHint) return "אוטומטי";

    const hint = programHint.toLowerCase();

    // Default mappings
    let program = programHint;

    if (hint.includes('cotton')) {
        program = "Cottons";
    } else if (hint.includes('synthetic') || hint.includes('poly')) {
        program = "Synthetics";
    } else if (hint.includes('delicate') || hint.includes('silk')) {
        program = "Delicates";
    } else if (hint.includes('hand')) {
        program = "Hand / Wool";
    }

    // Brand specifics adjustments
    if (machineBrand === 'Bosch') {
        if (program === "Synthetics") program = "Easy-Care";
    }

    return program;
}

function simulateAIResponse() {
    // Mock Logic
    const mockResults = {
        fabric: "95% Cotton, 5% Elastane",
        program_hint: "Synthetics",
        temp: 40,
        spin: 800,
        warnings: null
    };

    displayResult(mockResults);
}
