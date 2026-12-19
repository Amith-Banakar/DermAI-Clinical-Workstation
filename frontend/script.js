// ==========================================================================
// DOM ELEMENTS & GLOBAL STATE
// ==========================================================================
const API_BASE = (window.location.origin && window.location.origin.startsWith('http'))
    ? window.location.origin
    : 'http://127.0.0.1:8000';

const dropArea = document.getElementById('drop-area');
const fileInput = document.getElementById('fileElem');
const previewSection = document.getElementById('preview-section');
const imageToCrop = document.getElementById('image-to-crop');
const analyzeCropBtn = document.getElementById('analyze-crop-btn');
const resetBtn = document.getElementById('reset-btn');
const loadingSection = document.getElementById('loading-section');
const resultsSection = document.getElementById('results-section');
const dynamicResultsContainer = document.getElementById('dynamic-results-container');
const newAnalysisBtn = document.getElementById('new-analysis-btn');
const downloadReportBtn = document.getElementById('download-report-btn');
const saveSpotBtn = document.getElementById('save-spot-btn');
const errorToast = document.getElementById('error-toast');
const errorMessageText = document.getElementById('error-message-text');
const errorCloseBtn = document.getElementById('error-close-btn');
const scopeCard = document.getElementById('scope-card');

// Toolbar buttons
const zoomInBtn = document.getElementById('zoom-in-btn');
const zoomOutBtn = document.getElementById('zoom-out-btn');
const rotateBtn = document.getElementById('rotate-btn');
const resetCropBtn = document.getElementById('reset-crop-btn');

// Patient Modal Elements
const patientModal = document.getElementById('patient-modal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const confirmDownloadBtn = document.getElementById('confirm-download-btn');
const patientNameInput = document.getElementById('patient-name-input');
const evaluatorNameInput = document.getElementById('evaluator-name-input');
const modalDiseasePreview = document.getElementById('modal-disease-preview');
const modalConfPreview = document.getElementById('modal-conf-preview');

// Clinical Specifications Modal Elements
const specModal = document.getElementById('spec-modal');
const openSpecBtn = document.getElementById('open-spec-btn');
const specModalCloseBtn = document.getElementById('spec-modal-close-btn');
const closeSpecModalBtn = document.getElementById('close-spec-modal-btn');

// Session History Drawer Elements
const historyBackdrop = document.getElementById('history-backdrop');
const historyDrawer = document.getElementById('history-drawer');
const historyToggleBtn = document.getElementById('history-toggle-btn');
const historyCloseBtn = document.getElementById('history-close-btn');
const closeDrawerBtn = document.getElementById('close-drawer-btn');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const historySpotsContainer = document.getElementById('history-spots-container');
const emptyHistoryState = document.getElementById('empty-history-state');
const historyCountBadge = document.getElementById('history-count-badge');
const drawerSubtitle = document.getElementById('drawer-subtitle');

// Theme Switcher Elements
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');

let currentFile = null;
let currentFileDataUrl = null;
let cropper = null;
let latestDiagnosisData = null;
let sessionSpots = [];
let progressInterval = null;

// ==========================================================================
// CLINICAL KNOWLEDGE BASE & DERMATOLOGY GUIDELINES
// ==========================================================================
const CLINICAL_KNOWLEDGE_BASE = {
    "Actinic keratoses": {
        overview: "Pre-malignant scaly or crusty growth (solar keratosis) resulting from prolonged ultraviolet (UV) radiation. If untreated, 10-15% of lesions can progress into invasive cutaneous Squamous Cell Carcinoma (SCC).",
        treatments: [
            "Cryotherapy (Liquid Nitrogen Spray - 1st Line)",
            "Topical 5-Fluorouracil (5-FU 5% Cream)",
            "Imiquimod 3.75% or 5% Cream (Field Therapy)",
            "Photodynamic Therapy (PDT with ALA)"
        ],
        protocol: "Pre-Cancerous (High Priority). Prompt dermatological review advised within 3-4 weeks. Perform shave or punch biopsy if lesion displays induration, hyperkeratosis, or rapid growth.",
        prevention: "Broad-spectrum SPF 50+ sunscreen daily, UV-protective headwear, routine self-skin examinations every 3 months.",
        abcde: {
            asymmetry: "Mild to Moderate Asymmetry",
            asym_status: "warn",
            border: "Ill-defined, scaly or erythematous edge",
            border_status: "warn",
            color: "Erythematous base with yellow/white scale",
            color_status: "warn",
            diameter: "3mm - 8mm (Rough texture)",
            diam_status: "warn",
            evolution: "Pre-Cancerous Potential (SCC Risk)",
            evo_status: "flag"
        }
    },
    "Basal cell carcinoma": {
        overview: "The most frequent malignant skin neoplasm arising from non-keratinizing basal cells. Locally destructive and invasive with low metastatic potential; early excision yields >98% cure rate.",
        treatments: [
            "Standard Surgical Excision (4mm safety margin)",
            "Mohs Micrographic Surgery (for facial / delicate zones)",
            "Electrodessication and Curettage (ED&C)",
            "Topical Imiquimod or Vismodegib (Advanced/Inoperable)"
        ],
        protocol: "Malignant (Specialist Review). Urgent referral to a Dermatologist or Mohs Surgeon within 14 days. Diagnostic punch/shave biopsy required prior to definitive surgical excision.",
        prevention: "Strict photoprotection, avoid peak solar hours (10 AM - 4 PM), full body skin mapping annually.",
        abcde: {
            asymmetry: "Moderate Asymmetry",
            asym_status: "warn",
            border: "Pearly, rolled, translucent borders with telangiectasia",
            border_status: "flag",
            color: "Pearly pink, translucent, or pigmented streaks",
            color_status: "warn",
            diameter: "5mm - 15mm (Central ulceration common)",
            diam_status: "flag",
            evolution: "Malignant Neoplasm (Locally Invasive)",
            evo_status: "flag"
        }
    },
    "Benign keratosis-like lesions": {
        overview: "Common benign epidermal skin growths, including Seborrheic Keratoses, Solar Lentigines, and Lichenoid Keratoses. Non-malignant with zero risk of malignant transformation.",
        treatments: [
            "Clinical Reassurance (No medical treatment required)",
            "Cryotherapy (for irritated or cosmetic lesions)",
            "Light Curettage / Shave Removal",
            "Hydrogen peroxide 40% topical solution"
        ],
        protocol: "Benign (Non-Malignant). No urgent clinical intervention necessary unless symptomatic (pruritus, bleeding from friction) or displaying atypical dermoscopic features mimicking melanoma.",
        prevention: "General sun protection to prevent adjacent solar lentigines. Regular reassurance for anxious patients.",
        abcde: {
            asymmetry: "Mostly Symmetrical",
            asym_status: "pass",
            border: "Well-demarcated, 'stuck-on' appearance",
            border_status: "pass",
            color: "Uniform tan, brown, or dull greasy black",
            color_status: "pass",
            diameter: "Variable (2mm - 20mm)",
            diam_status: "pass",
            evolution: "Benign Non-Cancerous Keratosis",
            evo_status: "pass"
        }
    },
    "Dermatofibroma": {
        overview: "Harmless benign fibrous histiocytoma resulting from reactive fibroblastic proliferation, often triggered by minor trauma such as insect bites or folliculitis.",
        treatments: [
            "Reassurance & Observation (Primary management)",
            "Simple Excision (only if painful or recurrently nicked)",
            "Cryosurgical Flattening (Cosmetic flattening)"
        ],
        protocol: "Benign (Fibrous Nodule). Positive 'pinch / dimple sign' (lesion dimples inward on lateral compression). No malignant transformation risk.",
        prevention: "Avoid unnecessary trauma. No specific prevention required.",
        abcde: {
            asymmetry: "Highly Symmetrical round/oval nodule",
            asym_status: "pass",
            border: "Smooth, well-defined peripheral hyperpigmentation",
            border_status: "pass",
            color: "Firm brownish-red or pinkish center",
            color_status: "pass",
            diameter: "3mm - 10mm (Stable size)",
            diam_status: "pass",
            evolution: "Benign Reactive Fibroma",
            evo_status: "pass"
        }
    },
    "Melanocytic nevi": {
        overview: "Benign proliferation of melanocytes (common pigment mole). Majority remain stable and harmless throughout life, though dysplastic variants require systematic surveillance.",
        treatments: [
            "Routine Dermatological Observation",
            "Full Excisional Biopsy (if ABCDE changes observed)",
            "Serial Digital Dermoscopy Monitoring"
        ],
        protocol: "Benign (Common Mole). Baseline documentation recommended. Instruct patient on ABCDE self-monitoring and return for evaluation if asymmetry, border change, or bleeding occurs.",
        prevention: "Consistent application of broad-spectrum sunscreen, avoiding tanning beds, UV-protective apparel.",
        abcde: {
            asymmetry: "Symmetrical structural pattern",
            asym_status: "pass",
            border: "Regular, sharp, well-defined circumference",
            border_status: "pass",
            color: "Homogeneous light to dark brown pigment network",
            color_status: "pass",
            diameter: "< 6mm (Standard pencil eraser size)",
            diam_status: "pass",
            evolution: "Benign Melanocytic Stability",
            evo_status: "pass"
        }
    },
    "Melanoma": {
        overview: "High-grade malignant neoplasm arising from transformed melanocytes. Highly aggressive with potential for rapid lymphatic and hematogenous dissemination; early detection is critical for survival.",
        treatments: [
            "Urgent Wide Local Excision with defined margins",
            "Sentinel Lymph Node Biopsy (SLNB for depth >= 0.8mm)",
            "Targeted Therapy (BRAF/MEK inhibitors if mutant)",
            "Immune Checkpoint Inhibitors (PD-1 / CTLA-4)"
        ],
        protocol: "Malignant (Critical Alert). Urgent expedited referral to a certified Oncologic Dermatologist within 24-48 hours. Complete excisional biopsy with 1-2mm margin required (avoid partial shave).",
        prevention: "Rigorous UV avoidance, total body cutaneous examination every 3-6 months, digital mole mapping.",
        abcde: {
            asymmetry: "Marked Structural & Pigment Asymmetry",
            asym_status: "flag",
            border: "Irregular, notched, scalloped, or ragged margins",
            border_status: "flag",
            color: "Variegated shades (black, dark brown, red, white, blue)",
            color_status: "flag",
            diameter: "> 6mm (or rapidly expanding smaller lesion)",
            diam_status: "flag",
            evolution: "Rapid Changes in Size, Shape, Color, or Bleeding",
            evo_status: "flag"
        }
    },
    "Vascular lesions": {
        overview: "Benign proliferation of blood vessels in the dermis, including Cherry Angiomas, Pyogenic Granulomas, and Telangiectasias. Non-cancerous vascular anomalies.",
        treatments: [
            "Clinical Observation (Usually asymptomatic)",
            "Pulsed Dye Laser (PDL / Nd:YAG Laser)",
            "Electrodessication / Light Cautery",
            "Surgical Shave Removal (if recurrently bleeding)"
        ],
        protocol: "Benign (Vascular Anomaly). Complete blanching or red-lacunar dermoscopic pattern under diascopy. Reassure patient regarding benign nature.",
        prevention: "Protect against blunt mechanical trauma to prevent surface bleeding.",
        abcde: {
            asymmetry: "Symmetric circular or dome-shaped papule",
            asym_status: "pass",
            border: "Crisp, regular, non-infiltrative borders",
            border_status: "pass",
            color: "Bright cherry red, violaceous, or deep purple",
            color_status: "pass",
            diameter: "1mm - 6mm",
            diam_status: "pass",
            evolution: "Benign Vascular Proliferation",
            evo_status: "pass"
        }
    }
};

// ==========================================================================
// CLINICAL BENCHMARK SPECIMENS (ISIC VERIFIED SAMPLES)
// ==========================================================================
const CLINICAL_BENCHMARK_CASES = [
    {
        id: "mel",
        name: "Melanoma",
        type: "Cutaneous Melanoma",
        triage: "Malignant Neoplasm",
        badge: "danger",
        file: "Melanoma_Conf_91.0pct.jpg"
    },
    {
        id: "bcc",
        name: "Basal Cell Carcinoma",
        type: "Infiltrative Basal Cell",
        triage: "Malignant Neoplasm",
        badge: "danger",
        file: "Basal_cell_carcinoma_Conf_89.7pct.jpg"
    },
    {
        id: "akiec",
        name: "Actinic Keratoses",
        type: "Solar Keratosis",
        triage: "Pre-Cancerous",
        badge: "warning",
        file: "Actinic_keratoses_Conf_92.4pct.jpg"
    },
    {
        id: "nv",
        name: "Melanocytic Nevi",
        type: "Common Pigmented Mole",
        triage: "Benign Lesion",
        badge: "success",
        file: "Melanocytic_nevi_Conf_94.5pct.jpg"
    },
    {
        id: "bkl",
        name: "Benign Keratosis",
        type: "Seborrheic Keratosis",
        triage: "Benign Lesion",
        badge: "success",
        file: "Benign_keratosis-like_lesions_Conf_88.0pct.jpg"
    },
    {
        id: "df",
        name: "Dermatofibroma",
        type: "Fibrous Histiocytoma",
        triage: "Benign Lesion",
        badge: "success",
        file: "Dermatofibroma_Conf_95.7pct.jpg"
    },
    {
        id: "vasc",
        name: "Vascular Lesions",
        type: "Cherry Angioma",
        triage: "Benign Lesion",
        badge: "success",
        file: "Vascular_lesions_Conf_97.2pct.jpg"
    }
];

function initBenchmarkCases() {
    const grid = document.getElementById('benchmark-grid');
    if (!grid) return;
    grid.innerHTML = '';

    CLINICAL_BENCHMARK_CASES.forEach(c => {
        const item = document.createElement('div');
        item.className = 'benchmark-card';
        item.innerHTML = `
            <div class="benchmark-img-wrap">
                <img src="/demo_samples/${encodeURIComponent(c.file)}" alt="${c.name} Specimen" loading="lazy">
                <span class="benchmark-tag ${c.badge}">${c.triage}</span>
            </div>
            <div class="benchmark-info">
                <span class="benchmark-disease">${c.name}</span>
                <span class="benchmark-meta">${c.type}</span>
            </div>
            <div class="benchmark-action-row">
                <span class="benchmark-load-label">Load Specimen &rarr;</span>
            </div>
        `;

        item.addEventListener('click', async () => {
            await loadBenchmarkSample(c.file, c.name);
        });

        grid.appendChild(item);
    });
}

async function loadBenchmarkSample(filename, label) {
    try {
        const response = await fetch(`/demo_samples/${encodeURIComponent(filename)}`);
        if (!response.ok) throw new Error("Could not fetch benchmark image.");
        const blob = await response.blob();
        const file = new File([blob], filename, { type: "image/jpeg" });
        handleFileSelection(file);
    } catch (err) {
        showError(`Failed to load benchmark case: ${err.message}`);
    }
}

// ==========================================================================
// WORKFLOW STEPPER & THEME CONTROLLER
// ==========================================================================
function updateWorkflowStep(stepNum, allCompleted = false) {
    for (let i = 1; i <= 3; i++) {
        const stepEl = document.getElementById(`stepper-step-${i}`);
        if (stepEl) {
            if (allCompleted || i < stepNum || (stepNum === 3 && allCompleted)) {
                stepEl.className = 'stepper-step completed';
            } else if (i === stepNum) {
                stepEl.className = 'stepper-step active';
            } else {
                stepEl.className = 'stepper-step';
            }
        }
    }
}

function initTheme() {
    const savedTheme = localStorage.getItem('dermai_theme') || 'light';
    setTheme(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('dermai_theme', theme);
    if (themeIcon) {
        themeIcon.innerHTML = theme === 'light'
            ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`
            : `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
    }
    if (themeLabel) {
        themeLabel.innerText = theme === 'light' ? 'Radiology Dark' : 'Clinical Light';
    }
}

if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
    });
}

// ==========================================================================
// SESSION LESION HISTORY (MULTI-SPOT COMPARISON)
// ==========================================================================
function initSessionHistory() {
    updateHistoryBadge();
}

function updateHistoryBadge() {
    if (historyCountBadge) {
        historyCountBadge.innerText = sessionSpots.length;
    }
    if (drawerSubtitle) {
        drawerSubtitle.innerText = `${sessionSpots.length} spot${sessionSpots.length === 1 ? '' : 's'} recorded in current encounter`;
    }
}

function renderSessionHistory() {
    if (sessionSpots.length === 0) {
        emptyHistoryState.classList.remove('hidden');
        historySpotsContainer.innerHTML = '';
        historySpotsContainer.appendChild(emptyHistoryState);
        return;
    }

    emptyHistoryState.classList.add('hidden');
    historySpotsContainer.innerHTML = '';

    sessionSpots.forEach((spot, index) => {
        const card = document.createElement('div');
        card.className = 'history-spot-card';
        card.innerHTML = `
            <img src="${spot.thumbUrl}" alt="Spot thumbnail" class="history-thumb">
            <div class="history-info">
                <span class="history-spot-name">Spot #${index + 1}: ${spot.labelName || 'Lesion ROI'}</span>
                <span class="history-disease">${spot.top.disease} (${spot.top.confidence.toFixed(1)}%)</span>
                <span class="history-meta">${spot.top.risk_level} • ${spot.timestamp}</span>
            </div>
            <button class="delete-spot-btn" title="Remove Spot" data-index="${index}">&times;</button>
        `;

        card.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-spot-btn')) return;
            // Restore spot diagnosis view
            latestDiagnosisData = {
                data: spot.data,
                labelName: spot.labelName,
                thumbUrl: spot.thumbUrl
            };
            renderDiagnosticResults(spot.data, spot.labelName, spot.thumbUrl);
            closeHistoryDrawer();
        });

        const delBtn = card.querySelector('.delete-spot-btn');
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            sessionSpots.splice(index, 1);
            updateHistoryBadge();
            renderSessionHistory();
        });

        historySpotsContainer.appendChild(card);
    });
}

function openHistoryDrawer() {
    renderSessionHistory();
    historyBackdrop.classList.remove('hidden');
}

function closeHistoryDrawer() {
    historyBackdrop.classList.add('hidden');
}

if (historyToggleBtn) historyToggleBtn.addEventListener('click', openHistoryDrawer);
if (historyCloseBtn) historyCloseBtn.addEventListener('click', closeHistoryDrawer);
if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeHistoryDrawer);
if (historyBackdrop) {
    historyBackdrop.addEventListener('click', (e) => {
        if (e.target === historyBackdrop) closeHistoryDrawer();
    });
}

if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', () => {
        if (sessionSpots.length === 0) return;
        if (confirm("Clear all recorded spots for this session?")) {
            sessionSpots = [];
            updateHistoryBadge();
            renderSessionHistory();
        }
    });
}

if (saveSpotBtn) {
    saveSpotBtn.addEventListener('click', () => {
        if (!latestDiagnosisData) {
            showError("No active diagnosis to save.");
            return;
        }

        const top = latestDiagnosisData.data.top_prediction || latestDiagnosisData.data.predictions[0];
        const newSpot = {
            id: Date.now(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            labelName: `Spot ${sessionSpots.length + 1} (${top.disease.slice(0, 15)})`,
            top: top,
            data: latestDiagnosisData.data,
            thumbUrl: latestDiagnosisData.thumbUrl
        };

        sessionSpots.push(newSpot);
        updateHistoryBadge();
        
        saveSpotBtn.innerText = "✓ Spot Saved!";
        saveSpotBtn.style.background = "var(--success)";
        saveSpotBtn.style.color = "#fff";
        setTimeout(() => {
            saveSpotBtn.innerText = "➕ Save Spot to Session";
            saveSpotBtn.style.background = "";
            saveSpotBtn.style.color = "";
        }, 2000);
    });
}

// ==========================================================================
// DRAG & DROP AND FILE SELECTION
// ==========================================================================
if (dropArea) {
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
        }, false);
    });

    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, () => dropArea.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, () => dropArea.classList.remove('dragover'), false);
    });

    dropArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files && files.length > 0) {
            handleFileSelection(files[0]);
        }
    });
}

if (fileInput) {
    fileInput.addEventListener('change', function () {
        if (this.files && this.files.length > 0) {
            handleFileSelection(this.files[0]);
        }
    });
}

function handleFileSelection(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) {
        showError("Please select a valid image file (JPG or PNG).");
        return;
    }
    currentFile = file;

    const reader = new FileReader();
    reader.onload = function (e) {
        currentFileDataUrl = e.target.result;

        if (cropper) {
            cropper.destroy();
            cropper = null;
        }

        dropArea.classList.add('hidden');
        if (scopeCard) scopeCard.classList.add('hidden');
        resultsSection.classList.add('hidden');
        previewSection.classList.remove('hidden');
        updateWorkflowStep(2);

        imageToCrop.onload = function () {
            const resValEl = document.getElementById('specimen-res-val');
            if (resValEl && imageToCrop.naturalWidth && imageToCrop.naturalHeight) {
                resValEl.innerText = `${imageToCrop.naturalWidth} × ${imageToCrop.naturalHeight} px`;
            }

            if (typeof Cropper !== 'undefined') {
                try {
                    cropper = new Cropper(imageToCrop, {
                        viewMode: 1,
                        dragMode: 'move',
                        aspectRatio: 1,
                        autoCropArea: 0.25,
                        restore: false,
                        guides: true,
                        center: true,
                        highlight: false,
                        cropBoxMovable: true,
                        cropBoxResizable: true,
                        toggleDragModeOnDblclick: false,
                    });
                } catch (err) {
                    console.error("Cropper initialization error:", err);
                }
            }
        };
        imageToCrop.src = currentFileDataUrl;
    };
    reader.readAsDataURL(file);
}

// Toolbar controls
if (zoomInBtn) zoomInBtn.addEventListener('click', () => { if (cropper) cropper.zoom(0.1); });
if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => { if (cropper) cropper.zoom(-0.1); });
if (rotateBtn) rotateBtn.addEventListener('click', () => { if (cropper) cropper.rotate(90); });
if (resetCropBtn) resetCropBtn.addEventListener('click', () => { if (cropper) cropper.reset(); });

function resetToUpload() {
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }
    currentFile = null;
    currentFileDataUrl = null;
    latestDiagnosisData = null;
    if (fileInput) fileInput.value = '';
    previewSection.classList.add('hidden');
    resultsSection.classList.add('hidden');
    loadingSection.classList.add('hidden');
    dropArea.classList.remove('hidden');
    if (scopeCard) scopeCard.classList.remove('hidden');
    dynamicResultsContainer.innerHTML = '';
    updateWorkflowStep(1);
}

if (resetBtn) resetBtn.addEventListener('click', resetToUpload);
if (newAnalysisBtn) newAnalysisBtn.addEventListener('click', () => {
    resultsSection.classList.add('hidden');
    previewSection.classList.remove('hidden');
    updateWorkflowStep(2);
});

// Analyze Handlers
if (analyzeCropBtn) {
    analyzeCropBtn.addEventListener('click', () => {
        if (cropper) {
            const canvas = cropper.getCroppedCanvas({
                width: 448,
                height: 448,
                imageSmoothingEnabled: true,
                imageSmoothingQuality: 'high',
            });

            if (canvas) {
                canvas.toBlob((blob) => {
                    if (blob) {
                        const croppedThumb = canvas.toDataURL('image/jpeg');
                        sendImageForAnalysis(blob, "Cropped Lesion ROI", croppedThumb);
                    } else {
                        showError("Failed to convert cropped image.");
                    }
                }, 'image/jpeg', 0.95);
                return;
            }
        }
        
        if (currentFile) {
            sendImageForAnalysis(currentFile, currentFile.name, currentFileDataUrl);
        } else {
            showError("No image selected to analyze.");
        }
    });
}

// ==========================================================================
// CLINICAL DIAGNOSTIC PIPELINE ANIMATION
// ==========================================================================
function startPipelineAnimation() {
    const fill = document.getElementById('pipeline-fill');
    const percentage = document.getElementById('pipeline-percentage');
    const steps = [
        { id: 'step-1', statusId: 'status-1', targetPct: 25, text: 'Processing' },
        { id: 'step-2', statusId: 'status-2', targetPct: 50, text: 'Calibrating' },
        { id: 'step-3', statusId: 'status-3', targetPct: 75, text: 'Equalizing' },
        { id: 'step-4', statusId: 'status-4', targetPct: 90, text: 'Inference' },
        { id: 'step-5', statusId: 'status-5', targetPct: 98, text: 'Synthesizing' }
    ];

    // Reset all steps to initial state
    steps.forEach((step, idx) => {
        const el = document.getElementById(step.id);
        const st = document.getElementById(step.statusId);
        if (el && st) {
            el.className = idx === 0 ? 'pipeline-step-item active' : 'pipeline-step-item';
            st.innerText = idx === 0 ? step.text : 'Pending';
        }
    });
    if (fill) fill.style.width = '15%';
    if (percentage) percentage.innerText = '15%';

    let currentStepIdx = 0;
    let progress = 15;

    if (progressInterval) clearInterval(progressInterval);

    progressInterval = setInterval(() => {
        if (currentStepIdx < steps.length) {
            const currentStep = steps[currentStepIdx];
            if (progress < currentStep.targetPct) {
                progress += 5;
                if (fill) fill.style.width = `${progress}%`;
                if (percentage) percentage.innerText = `${progress}%`;
            } else {
                const el = document.getElementById(currentStep.id);
                const st = document.getElementById(currentStep.statusId);
                if (el && st) {
                    el.className = 'pipeline-step-item completed';
                    st.innerText = 'Complete';
                }

                currentStepIdx++;
                if (currentStepIdx < steps.length) {
                    const nextStep = steps[currentStepIdx];
                    const nextEl = document.getElementById(nextStep.id);
                    const nextSt = document.getElementById(nextStep.statusId);
                    if (nextEl && nextSt) {
                        nextEl.className = 'pipeline-step-item active';
                        nextSt.innerText = nextStep.text;
                    }
                }
            }
        }
    }, 120);
}

function completePipelineAnimation(callback) {
    if (progressInterval) clearInterval(progressInterval);
    const fill = document.getElementById('pipeline-fill');
    const percentage = document.getElementById('pipeline-percentage');
    
    // Mark all steps complete
    for (let i = 1; i <= 5; i++) {
        const el = document.getElementById(`step-${i}`);
        const st = document.getElementById(`status-${i}`);
        if (el) el.className = 'pipeline-step-item completed';
        if (st) st.innerText = 'Complete';
    }

    if (fill) fill.style.width = '100%';
    if (percentage) percentage.innerText = '100%';

    setTimeout(() => {
        if (callback) callback();
    }, 200);
}

// ==========================================================================
// API CALL & DIAGNOSTIC RENDERING
// ==========================================================================
async function sendImageForAnalysis(fileOrBlob, labelName, thumbnailDataUrl) {
    previewSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    dynamicResultsContainer.innerHTML = '';
    
    const scannerImg = document.getElementById('scanner-preview-img');
    if (scannerImg) {
        scannerImg.src = thumbnailDataUrl || currentFileDataUrl || '';
    }
    
    startPipelineAnimation();

    const formData = new FormData();
    formData.append("file", fileOrBlob, currentFile ? currentFile.name : "lesion.jpg");

    try {
        const response = await fetch(`${API_BASE}/predict`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "An error occurred during analysis.");
        }

        completePipelineAnimation(() => {
            loadingSection.classList.add('hidden');
            renderDiagnosticResults(data, labelName, thumbnailDataUrl);
        });

    } catch (error) {
        if (progressInterval) clearInterval(progressInterval);
        loadingSection.classList.add('hidden');
        console.error("Error analyzing lesion:", error);
        showError(`Analysis failed: ${error.message}`);
        previewSection.classList.remove('hidden');
    }
}

// ==========================================================================
// RENDER FULL RESULTS (DIFFERENTIAL, XAI SPLIT-SLIDER & CLINICAL TABS)
// ==========================================================================
function renderDiagnosticResults(data, labelName, thumbUrl) {
    const top = data.top_prediction || data.predictions[0];
    const predictions = data.predictions || [];
    const gradcamUrl = data.gradcam_url;
    const isLowConfidence = data.is_low_confidence;
    const isCloseDifferential = data.is_close_differential;
    const isOutOfScopePattern = data.is_out_of_scope_pattern;

    latestDiagnosisData = {
        data: data,
        labelName: labelName,
        thumbUrl: thumbUrl
    };

    // Clinical Guidance & Knowledge Lookup
    const clinicalMeta = CLINICAL_KNOWLEDGE_BASE[top.disease] || {
        overview: top.description || "Dermatological lesion evaluated.",
        treatments: ["Dermatological Consultation Recommended"],
        protocol: "Standard clinical evaluation.",
        prevention: "Protect skin from excessive UV exposure."
    };

    function getAbcdeStatusLabel(status) {
        if (status === 'flag') return 'Suspicious / Flagged';
        if (status === 'warn') return 'Atypical / Monitored';
        return 'Low Risk / Symmetrical';
    }

    let abcdeHtml = '';
    if (clinicalMeta && clinicalMeta.abcde) {
        const a = clinicalMeta.abcde;
        abcdeHtml = `
            <div class="card abcde-card">
                <div class="abcde-card-header">
                    <div>
                        <h3 class="abcde-card-title">Dermoscopic ABCDE Morphological Criteria</h3>
                        <p class="abcde-card-sub">Standardized dermatological feature assessment for <strong>${top.disease}</strong></p>
                    </div>
                    <span class="abcde-standard-badge">ISIC / AAD Dermoscopy Standard</span>
                </div>
                <div class="abcde-grid">
                    <div class="abcde-item">
                        <div class="abcde-header-row">
                            <div class="abcde-letter-badge">A</div>
                            <span class="abcde-name">Asymmetry</span>
                        </div>
                        <span class="abcde-tag ${a.asym_status}">${getAbcdeStatusLabel(a.asym_status)}</span>
                        <p class="abcde-text">${a.asymmetry}</p>
                    </div>
                    <div class="abcde-item">
                        <div class="abcde-header-row">
                            <div class="abcde-letter-badge">B</div>
                            <span class="abcde-name">Border</span>
                        </div>
                        <span class="abcde-tag ${a.border_status}">${getAbcdeStatusLabel(a.border_status)}</span>
                        <p class="abcde-text">${a.border}</p>
                    </div>
                    <div class="abcde-item">
                        <div class="abcde-header-row">
                            <div class="abcde-letter-badge">C</div>
                            <span class="abcde-name">Color</span>
                        </div>
                        <span class="abcde-tag ${a.color_status}">${getAbcdeStatusLabel(a.color_status)}</span>
                        <p class="abcde-text">${a.color}</p>
                    </div>
                    <div class="abcde-item">
                        <div class="abcde-header-row">
                            <div class="abcde-letter-badge">D</div>
                            <span class="abcde-name">Diameter</span>
                        </div>
                        <span class="abcde-tag ${a.diam_status}">${getAbcdeStatusLabel(a.diam_status)}</span>
                        <p class="abcde-text">${a.diameter}</p>
                    </div>
                    <div class="abcde-item">
                        <div class="abcde-header-row">
                            <div class="abcde-letter-badge">E</div>
                            <span class="abcde-name">Evolution</span>
                        </div>
                        <span class="abcde-tag ${a.evo_status}">${getAbcdeStatusLabel(a.evo_status)}</span>
                        <p class="abcde-text">${a.evolution}</p>
                    </div>
                </div>
            </div>
        `;
    }

    // Clinical Warning & Scope Advisory Banner
    let warningHtml = '';
    if (isOutOfScopePattern || isLowConfidence || isCloseDifferential) {
        let advisoryTitle = isOutOfScopePattern
            ? `Diagnostic Advisory: Non-Target or Diffuse Pattern (${top.confidence.toFixed(1)}% Primary Confidence)`
            : `Clinical Advisory: Moderate Diagnostic Confidence (${top.confidence.toFixed(1)}%)`;
            
        let advisoryText = isOutOfScopePattern
            ? `The neural network detected atypical or diffuse distribution. <strong>If this image is a widespread rash (e.g. eczema, allergic dermatitis, hives, psoriasis), unblemished normal skin, or a non-pigmented condition</strong>, note that it falls outside the 7 focal dermoscopic lesion classes and requires in-person clinical evaluation.`
            : `The neural network detected shared morphological markers between <strong>${predictions.map(p => p.disease).slice(0, 2).join(' and ')}</strong>. To maximize confidence, use the <strong>ROI Box</strong> to frame the active lesion tightly without adjacent skin folds.`;

        warningHtml = `
            <div class="clinical-warning-banner">
                <div class="warning-icon">!</div>
                <div class="warning-content">
                    <h4>${advisoryTitle}</h4>
                    <p>${advisoryText}</p>
                </div>
            </div>
        `;
    }

    // Differential List Items
    let differentialItemsHtml = '';
    predictions.slice(0, 3).forEach((item, index) => {
        const rankClass = `fill-rank-${index + 1}`;
        differentialItemsHtml += `
            <div class="differential-item">
                <div class="diff-header">
                    <div>
                        <span class="diff-rank">#${index + 1}</span>
                        <span class="diff-disease">${item.disease}</span>
                    </div>
                    <span class="diff-percent">${item.confidence.toFixed(1)}%</span>
                </div>
                <div class="confidence-bar">
                    <div class="confidence-fill ${rankClass}" style="width: ${item.confidence}%"></div>
                </div>
            </div>
        `;
    });

    // Triage & Histopathology Metadata Lookup for Left Column Balance
    const PATHOLOGY_META = {
        "Actinic keratoses": {
            histology: "Keratinocytic Dysplasia / Solar Keratosis",
            urgencyTag: "High Priority (3-4 Wks)",
            urgencyClass: "warning",
            careStandard: "Liquid N2 Spray or 5-FU Field Therapy"
        },
        "Basal cell carcinoma": {
            histology: "Malignant Basaloid Cell Neoplasm",
            urgencyTag: "Specialist Review (14 Days)",
            urgencyClass: "danger",
            careStandard: "Mohs Micrographic Surgery or Excision"
        },
        "Melanoma": {
            histology: "Atypical Melanocytic Proliferation",
            urgencyTag: "Critical Urgent (<72 Hours)",
            urgencyClass: "danger",
            careStandard: "Urgent Full-Thickness Excisional Biopsy"
        },
        "Melanocytic nevi": {
            histology: "Benign Melanocytic Nevus",
            urgencyTag: "Benign / Routine",
            urgencyClass: "success",
            careStandard: "Annual Full-Body Skin Examination"
        },
        "Benign keratosis-like lesions": {
            histology: "Benign Epidermal Proliferation (Seborrheic)",
            urgencyTag: "Benign / Low Risk",
            urgencyClass: "success",
            careStandard: "Clinical Assurance or Electrosurgical Removal"
        },
        "Dermatofibroma": {
            histology: "Benign Dermal Fibrohistiocytic Nodule",
            urgencyTag: "Benign / Non-Malignant",
            urgencyClass: "success",
            careStandard: "No Intervention Required unless symptomatic"
        },
        "Vascular lesions": {
            histology: "Benign Endothelial / Capillary Proliferation",
            urgencyTag: "Benign Anomaly",
            urgencyClass: "success",
            careStandard: "Observation or Vascular Laser if cosmetic"
        }
    };

    const metaInfo = PATHOLOGY_META[top.disease] || {
        histology: "Cutaneous Focal Lesion",
        urgencyTag: "Clinical Evaluation",
        urgencyClass: "warning",
        careStandard: "Dermatological Consultation"
    };

    const secondPredConf = predictions[1] ? predictions[1].confidence : 0;
    const confMargin = Math.max(0, top.confidence - secondPredConf).toFixed(1);

    // Build Full Result Template
    const resultHtml = `
        <div class="result-item">
            ${warningHtml}

            <div class="result-cards">
                <!-- Differential Diagnosis Card -->
                <div class="card prediction-card">
                    <h3>Primary Diagnosis & Differential</h3>
                    
                    <div class="primary-diagnosis-banner">
                        <div class="primary-disease-header">
                            <div class="disease-name">${top.disease}</div>
                            <span class="risk-badge ${top.risk_color || 'warning'}">${top.risk_level || 'Evaluated'}</span>
                        </div>
                        <div class="confidence-bar" style="height: 10px; margin-bottom: 8px;">
                            <div class="confidence-fill fill-rank-1" style="width: ${top.confidence}%"></div>
                        </div>
                        <div style="font-size: 1rem; font-weight: 800; color: var(--accent); margin-bottom: 6px;">
                            ${top.confidence.toFixed(1)}% Primary Confidence
                        </div>
                        <p class="primary-desc">${clinicalMeta.overview}</p>
                    </div>

                    <h4 style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 10px; font-weight: 700;">
                        Top 3 Differential Diagnostic Ranking:
                    </h4>
                    <div class="differential-list">
                        ${differentialItemsHtml}
                    </div>

                    <!-- Physician's Clinical Triage Protocol Card -->
                    <div class="clinical-triage-card">
                        <div class="triage-card-header">
                            <div class="triage-header-title">
                                <span class="triage-badge-pill">Clinical Triage Protocol</span>
                                <span class="triage-sub-title">Physician Action & Referral Urgency</span>
                            </div>
                            <span class="triage-urgency-tag ${metaInfo.urgencyClass}">${metaInfo.urgencyTag}</span>
                        </div>
                        <p class="triage-protocol-body">${clinicalMeta.protocol}</p>

                        <div class="triage-metric-matrix">
                            <div class="triage-metric-box">
                                <span class="triage-metric-label">Diagnostic Separation</span>
                                <span class="triage-metric-val highlight">+${confMargin}% vs #2</span>
                            </div>
                            <div class="triage-metric-box">
                                <span class="triage-metric-label">Histopathological Type</span>
                                <span class="triage-metric-val">${metaInfo.histology}</span>
                            </div>
                            <div class="triage-metric-box">
                                <span class="triage-metric-label">1st-Line Standard</span>
                                <span class="triage-metric-val">${metaInfo.careStandard}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Primary Evidence-Based Interventions -->
                    <div class="quick-interventions-card">
                        <span class="interventions-label">Key Evidence-Based Interventions:</span>
                        <div class="interventions-pill-wrap">
                            ${clinicalMeta.treatments.slice(0, 3).map(t => `<span class="intervention-pill">&bull; ${t}</span>`).join('')}
                        </div>
                    </div>
                </div>

                <!-- Interactive Explainable AI (Grad-CAM) Card -->
                <div class="card xai-card">
                    <div class="xai-header-bar">
                        <div>
                            <h3 class="xai-card-title">Explainable AI (Grad-CAM Saliency)</h3>
                            <p class="xai-card-subtitle">Spatial gradient activation map over target lesion tissue</p>
                        </div>
                        <div class="xai-mode-toggle">
                            <button type="button" class="mode-btn active" id="mode-split-btn">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; vertical-align: -1px;">
                                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                    <line x1="12" y1="3" x2="12" y2="21"></line>
                                </svg>Split View
                            </button>
                            <button type="button" class="mode-btn" id="mode-blend-btn">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px; vertical-align: -1px;">
                                    <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                                    <polyline points="2 17 12 22 22 17"></polyline>
                                    <polyline points="2 12 12 17 22 12"></polyline>
                                </svg>Opacity Blend
                            </button>
                        </div>
                    </div>

                    <!-- Interactive Split View Slider Container -->
                    <div class="interactive-compare-box" id="compare-box" title="Drag slider or click anywhere to compare">
                        <img src="${thumbUrl || gradcamUrl}" class="compare-img-base" id="compare-base" alt="Raw lesion">
                        <img src="${gradcamUrl}" class="compare-img-overlay" id="compare-overlay" alt="Grad-CAM heatmap">
                        <div class="compare-slider-divider" id="compare-divider" style="left: 50%;">
                            <div class="compare-handle" id="compare-handle">
                                <span class="compare-handle-pill" id="compare-pill">50%</span>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="15 18 9 12 15 6"></polyline>
                                    <polyline points="9 18 3 12 9 6" style="display:none;"></polyline>
                                </svg>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="9 18 15 12 9 6"></polyline>
                                </svg>
                            </div>
                        </div>
                        <span class="compare-badge badge-left" id="badge-left">
                            <span class="xai-live-dot"></span> Grad-CAM Heatmap
                        </span>
                        <span class="compare-badge badge-right" id="badge-right">Raw Tissue</span>
                    </div>

                    <!-- Split Presets & Auto-Scan Toolbar -->
                    <div class="split-presets-bar" id="split-presets-bar">
                        <button type="button" class="split-preset-btn" data-pct="100">100% Heatmap</button>
                        <button type="button" class="split-preset-btn active" data-pct="50">50 / 50 Split</button>
                        <button type="button" class="split-preset-btn" data-pct="0">Raw Tissue</button>
                        <button type="button" class="split-preset-btn auto-scan-btn" id="auto-scan-btn">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="margin-right: 4px;">
                                <polygon points="5 3 19 12 5 21 5 3"></polygon>
                            </svg>Auto Scan
                        </button>
                    </div>

                    <!-- Opacity Blend Slider Container (Hidden by default in Split Mode) -->
                    <div class="blend-controls hidden" id="blend-controls">
                        <div class="blend-header">
                            <span class="blend-label">Heatmap Overlay Intensity:</span>
                            <span class="blend-val-badge" id="blend-val-badge">85%</span>
                        </div>
                        <div class="blend-slider-row">
                            <span class="blend-bound-lbl">Raw (0%)</span>
                            <input type="range" min="0" max="100" value="85" class="blend-range-input" id="blend-slider">
                            <span class="blend-bound-lbl">Pure Heat (100%)</span>
                        </div>
                        <div class="blend-presets">
                            <button type="button" class="preset-btn" data-val="0">Raw Specimen</button>
                            <button type="button" class="preset-btn" data-val="40">40% Subtle</button>
                            <button type="button" class="preset-btn active" data-val="85">85% Clinical Focus</button>
                            <button type="button" class="preset-btn" data-val="100">100% Heatmap</button>
                        </div>
                    </div>

                    <!-- Enhanced Gradient Saliency Legend Bar -->
                    <div class="xai-legend-card">
                        <div class="xai-legend-scale">
                            <span class="scale-lbl">0.0 (Base Tissue)</span>
                            <span class="scale-lbl">0.5 (Intermediate)</span>
                            <span class="scale-lbl peak-lbl">1.0 (Peak Attention)</span>
                        </div>
                        <div class="legend-bar"></div>
                        <p class="xai-legend-note">Warm red &amp; amber foci mark peak neural feature attention responsible for the primary diagnosis.</p>
                    </div>
                </div>
            </div>

            ${abcdeHtml}

            <!-- Clinical Guidance & Treatment Matrix Tabs -->
            <div class="clinical-tabs-section">
                <!-- Global Precautionary Notice applying to all clinical guidance -->
                <div class="clinical-disclaimer-note">
                    <div class="disclaimer-icon">!</div>
                    <div class="disclaimer-text">
                        <strong>Clinical Precautionary Notice (Not a Definitive Medical Solution):</strong>
                        <p>The information, treatment options, and guidance presented below are strictly <em>preventive guidelines and supportive risk-reduction precautions</em>, not a definitive solution or clinical prescription. You must meet a qualified dermatologist for an accurate clinical diagnosis, dermoscopic examination, and personalized therapeutic care.</p>
                    </div>
                </div>

                <div class="tabs-nav">
                    <button type="button" class="tab-btn active" data-tab="overview">Pathophysiology</button>
                    <button type="button" class="tab-btn" data-tab="treatments">Treatment Options</button>
                    <button type="button" class="tab-btn" data-tab="protocol">Doctor Referral Protocol</button>
                    <button type="button" class="tab-btn" data-tab="prevention">Sun Safety & Prevention</button>
                </div>

                <div class="tab-content-panel" id="tab-content-overview">
                    <h5>Pathological Description & Diagnostic Notes:</h5>
                    <p>${clinicalMeta.overview}</p>
                </div>

                <div class="tab-content-panel hidden" id="tab-content-treatments">
                    <h5>Evidence-Based Clinical Interventions:</h5>
                    <div class="clinical-badge-list">
                        ${clinicalMeta.treatments.map(t => `<span class="clinical-pill">&bull; ${t}</span>`).join('')}
                    </div>
                </div>

                <div class="tab-content-panel hidden" id="tab-content-protocol">
                    <h5>Clinical Action & Referral Urgency:</h5>
                    <div class="action-protocol-box">
                        <strong>Protocol:</strong> ${clinicalMeta.protocol}
                    </div>
                </div>

                <div class="tab-content-panel hidden" id="tab-content-prevention">
                    <h5>Patient Self-Care & Long-Term Photoprotection:</h5>
                    <p>${clinicalMeta.prevention}</p>
                </div>
            </div>
        </div>
    `;

    dynamicResultsContainer.innerHTML = resultHtml;
    resultsSection.classList.remove('hidden');
    updateWorkflowStep(3, true);

    // Initialize Interactive Sub-Components
    initGradCamSplitSlider();
    initClinicalTabs();
}

// ==========================================================================
// INTERACTIVE GRAD-CAM SPLIT SLIDER & BLEND CONTROLLER
// ==========================================================================
let autoScanAnimId = null;
let isAutoScanning = false;

function initGradCamSplitSlider() {
    const compareBox = document.getElementById('compare-box');
    const compareOverlay = document.getElementById('compare-overlay');
    const divider = document.getElementById('compare-divider');
    const pill = document.getElementById('compare-pill');
    const modeSplitBtn = document.getElementById('mode-split-btn');
    const modeBlendBtn = document.getElementById('mode-blend-btn');
    const blendControls = document.getElementById('blend-controls');
    const blendSlider = document.getElementById('blend-slider');
    const blendValBadge = document.getElementById('blend-val-badge');
    const badgeLeft = document.getElementById('badge-left');
    const badgeRight = document.getElementById('badge-right');
    const splitPresetsBar = document.getElementById('split-presets-bar');
    const autoScanBtn = document.getElementById('auto-scan-btn');

    if (!compareBox || !compareOverlay || !divider) return;

    let isDragging = false;
    let currentPct = 50;

    function stopAutoScan() {
        if (isAutoScanning) {
            isAutoScanning = false;
            if (autoScanAnimId) cancelAnimationFrame(autoScanAnimId);
            if (autoScanBtn) {
                autoScanBtn.classList.remove('scanning');
                autoScanBtn.innerHTML = `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="margin-right: 4px;">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>Auto Scan
                `;
            }
        }
    }

    function applySplitPercent(pct, smooth = false) {
        pct = Math.max(0, Math.min(100, pct));
        currentPct = pct;
        const rightInset = 100 - pct;

        if (smooth) {
            compareOverlay.style.transition = 'clip-path 0.22s ease-out, -webkit-clip-path 0.22s ease-out';
            divider.style.transition = 'left 0.22s ease-out';
        } else {
            compareOverlay.style.transition = 'none';
            divider.style.transition = 'none';
        }

        compareOverlay.style.clipPath = `inset(0 ${rightInset}% 0 0)`;
        compareOverlay.style.webkitClipPath = `inset(0 ${rightInset}% 0 0)`;
        divider.style.left = `${pct}%`;

        if (pill) {
            pill.innerText = `${Math.round(pct)}%`;
        }

        // Contextual badge opacity: fade badge when divider passes underneath
        if (badgeLeft) {
            badgeLeft.style.opacity = pct < 22 ? '0.2' : '1';
        }
        if (badgeRight) {
            badgeRight.style.opacity = pct > 78 ? '0.2' : '1';
        }

        // Sync active state on split preset buttons
        const presetBtns = document.querySelectorAll('.split-preset-btn:not(.auto-scan-btn)');
        presetBtns.forEach(btn => {
            const pVal = parseInt(btn.getAttribute('data-pct'), 10);
            if (Math.abs(pVal - pct) < 3) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    function setSplitFromClientX(clientX, smooth = false) {
        const rect = compareBox.getBoundingClientRect();
        let x = clientX - rect.left;
        if (x < 0) x = 0;
        if (x > rect.width) x = rect.width;
        const pct = (x / rect.width) * 100;
        applySplitPercent(pct, smooth);
    }

    // Pointer Events for Dragging and Touch Support
    compareBox.addEventListener('pointerdown', (e) => {
        if (!modeSplitBtn.classList.contains('active')) return;
        stopAutoScan();
        isDragging = true;
        compareBox.classList.add('is-dragging');
        try { compareBox.setPointerCapture(e.pointerId); } catch (_) {}
        setSplitFromClientX(e.clientX, false);
    });

    compareBox.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        setSplitFromClientX(e.clientX, false);
    });

    const stopDragging = (e) => {
        if (isDragging) {
            isDragging = false;
            compareBox.classList.remove('is-dragging');
            try { compareBox.releasePointerCapture(e.pointerId); } catch (_) {}
        }
    };

    compareBox.addEventListener('pointerup', stopDragging);
    compareBox.addEventListener('pointercancel', stopDragging);

    // Split Presets
    const splitPresetBtns = document.querySelectorAll('.split-preset-btn:not(.auto-scan-btn)');
    splitPresetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            stopAutoScan();
            const pct = parseInt(btn.getAttribute('data-pct'), 10);
            applySplitPercent(pct, true);
        });
    });

    // Auto Scan Animation Feature
    if (autoScanBtn) {
        autoScanBtn.addEventListener('click', () => {
            if (isAutoScanning) {
                stopAutoScan();
            } else {
                isAutoScanning = true;
                autoScanBtn.classList.add('scanning');
                autoScanBtn.innerHTML = `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="margin-right: 4px;">
                        <rect x="6" y="4" width="4" height="16"></rect>
                        <rect x="14" y="4" width="4" height="16"></rect>
                    </svg>Pause Scan
                `;

                let startTime = performance.now();
                function stepScan(now) {
                    if (!isAutoScanning) return;
                    const elapsed = (now - startTime) / 1000;
                    // Sinusoidal sweep between 15% and 85% over 3.2 seconds
                    const sweep = 50 + 35 * Math.sin(elapsed * (Math.PI / 1.6));
                    applySplitPercent(sweep, false);
                    autoScanAnimId = requestAnimationFrame(stepScan);
                }
                autoScanAnimId = requestAnimationFrame(stepScan);
            }
        });
    }

    // Mode Switcher (Split vs Blend)
    if (modeSplitBtn && modeBlendBtn && blendControls) {
        modeSplitBtn.addEventListener('click', () => {
            stopAutoScan();
            modeSplitBtn.classList.add('active');
            modeBlendBtn.classList.remove('active');
            blendControls.classList.add('hidden');
            if (splitPresetsBar) splitPresetsBar.classList.remove('hidden');
            divider.classList.remove('hidden');
            if (badgeLeft) badgeLeft.classList.remove('hidden');
            if (badgeRight) badgeRight.classList.remove('hidden');
            compareBox.style.cursor = 'ew-resize';
            
            compareOverlay.style.opacity = '1';
            applySplitPercent(50, true);
        });

        modeBlendBtn.addEventListener('click', () => {
            stopAutoScan();
            modeBlendBtn.classList.add('active');
            modeSplitBtn.classList.remove('active');
            blendControls.classList.remove('hidden');
            if (splitPresetsBar) splitPresetsBar.classList.add('hidden');
            divider.classList.add('hidden');
            if (badgeLeft) badgeLeft.classList.add('hidden');
            if (badgeRight) badgeRight.classList.add('hidden');
            compareBox.style.cursor = 'default';

            compareOverlay.style.clipPath = 'none';
            compareOverlay.style.webkitClipPath = 'none';
            if (blendSlider) {
                const val = blendSlider.value;
                compareOverlay.style.opacity = `${val / 100}`;
                if (blendValBadge) blendValBadge.innerText = `${val}%`;
            }
        });
    }

    // Blend slider input
    if (blendSlider) {
        blendSlider.addEventListener('input', (e) => {
            const val = e.target.value;
            compareOverlay.style.opacity = `${val / 100}`;
            if (blendValBadge) blendValBadge.innerText = `${val}%`;

            // Sync preset active state
            const blendPresetBtns = document.querySelectorAll('.blend-presets .preset-btn');
            blendPresetBtns.forEach(btn => {
                if (parseInt(btn.getAttribute('data-val'), 10) === parseInt(val, 10)) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
        });
    }

    // Blend Preset Buttons
    const blendPresets = document.querySelectorAll('.blend-presets .preset-btn');
    blendPresets.forEach(btn => {
        btn.addEventListener('click', () => {
            const val = btn.getAttribute('data-val');
            if (blendSlider) {
                blendSlider.value = val;
                compareOverlay.style.opacity = `${val / 100}`;
                if (blendValBadge) blendValBadge.innerText = `${val}%`;
            }
            blendPresets.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Initialize to 50%
    applySplitPercent(50, false);
}

// ==========================================================================
// CLINICAL TABS CONTROLLER
// ==========================================================================
function initClinicalTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const tabName = btn.getAttribute('data-tab');
            ['overview', 'treatments', 'protocol', 'prevention'].forEach(name => {
                const panel = document.getElementById(`tab-content-${name}`);
                if (panel) {
                    if (name === tabName) {
                        panel.classList.remove('hidden');
                    } else {
                        panel.classList.add('hidden');
                    }
                }
            });
        });
    });
}

// ==========================================================================
// PATIENT MODAL & PDF REPORT GENERATION
// ==========================================================================
function openPatientModal() {
    if (!latestDiagnosisData) {
        showError("Please analyze a skin lesion first before downloading the report.");
        return;
    }
    const top = latestDiagnosisData.data.top_prediction || latestDiagnosisData.data.predictions[0];
    modalDiseasePreview.innerText = top.disease;
    modalConfPreview.innerText = `${top.confidence.toFixed(1)}% • ${top.risk_level || 'Evaluated'}`;
    patientModal.classList.remove('hidden');
    patientNameInput.focus();
}

function closePatientModal() {
    patientModal.classList.add('hidden');
}

function openSpecModal() {
    if (specModal) specModal.classList.remove('hidden');
}

function closeSpecModal() {
    if (specModal) specModal.classList.add('hidden');
}

if (openSpecBtn) openSpecBtn.addEventListener('click', openSpecModal);
if (specModalCloseBtn) specModalCloseBtn.addEventListener('click', closeSpecModal);
if (closeSpecModalBtn) closeSpecModalBtn.addEventListener('click', closeSpecModal);
if (specModal) {
    specModal.addEventListener('click', (e) => {
        if (e.target === specModal) closeSpecModal();
    });
}

if (downloadReportBtn) downloadReportBtn.addEventListener('click', openPatientModal);
if (modalCloseBtn) modalCloseBtn.addEventListener('click', closePatientModal);
if (cancelModalBtn) cancelModalBtn.addEventListener('click', closePatientModal);

if (confirmDownloadBtn) {
    confirmDownloadBtn.addEventListener('click', async () => {
        if (!latestDiagnosisData) return;

        const patientName = (patientNameInput ? patientNameInput.value.trim() : "") || "Anonymous Patient";
        const docField = document.getElementById('evaluator-name-input');
        const doctorName = docField ? docField.value.trim() : "";
        const top = latestDiagnosisData.data.top_prediction || latestDiagnosisData.data.predictions[0];

        confirmDownloadBtn.disabled = true;
        confirmDownloadBtn.innerText = "Generating Clinical PDF...";

        const reportPayload = {
            patient_name: patientName,
            doctor_name: doctorName,
            disease_name: top.disease,
            confidence: top.confidence,
            risk_level: top.risk_level || "Evaluated",
            predictions: latestDiagnosisData.data.predictions || [],
            original_image_base64: latestDiagnosisData.thumbUrl || "",
            gradcam_image_base64: latestDiagnosisData.data.gradcam_url || ""
        };

        try {
            const response = await fetch(`${API_BASE}/api/generate-report`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(reportPayload)
            });

            if (!response.ok) {
                throw new Error("Failed to generate clinical PDF report from server.");
            }

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            const safeName = patientName.replace(/[^a-zA-Z0-9_-]/g, '_');
            a.download = `Clinical_Report_${safeName}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

            closePatientModal();
            updateWorkflowStep(3, true);
        } catch (err) {
            console.error("Report generation failed:", err);
            showError(`Error creating PDF: ${err.message}`);
        } finally {
            confirmDownloadBtn.disabled = false;
            confirmDownloadBtn.innerText = "Generate & Download Report";
        }
    });
}

// ==========================================================================
// CUSTOM ERROR TOAST
// ==========================================================================
function showError(message) {
    if (!errorToast || !errorMessageText) return;
    errorMessageText.innerText = message;
    errorToast.classList.remove('hidden');
    setTimeout(() => {
        errorToast.classList.add('hidden');
    }, 5000);
}

if (errorCloseBtn) {
    errorCloseBtn.addEventListener('click', () => {
        errorToast.classList.add('hidden');
    });
}

// ==========================================================================
// APP INITIALIZATION
// ==========================================================================
window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initBenchmarkCases();
    initSessionHistory();
});
