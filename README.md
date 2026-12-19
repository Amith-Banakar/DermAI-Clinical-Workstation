# DermAI — Clinical Dermatology Decision Support & Explainable AI

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-EfficientNet--B0-FF6F00?logo=tensorflow&logoColor=white)
![Explainable AI](https://img.shields.io/badge/XAI-Grad--CAM-6A1B9A)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

An AI-powered skin lesion classification and clinical decision support workstation built with **EfficientNet-B0**, **FastAPI**, **Grad-CAM Explainable AI (XAI)**, and automated **PDF clinical reporting**.

> **Medical Disclaimer:** This system is a computer-aided decision support (CADx) tool built for research and educational purposes. It is **not** a medical device and does **not** replace a qualified dermatologist or histopathological biopsy.

---

## System Workflow

```mermaid
flowchart LR
    A["Image Upload<br/>(JPEG / PNG)"] --> B["ROI Cropping &<br/>Skin Validation"]
    B --> C["4-Stream Ensemble<br/>(EfficientNet-B0)"]
    C --> D["Top-3 Differential<br/>Diagnosis"]
    C --> E["Grad-CAM Heatmap<br/>(Explainable AI)"]
    D --> F["ABCDE Criteria &<br/>Triage Guidance"]
    D --> G["Automated PDF<br/>Clinical Report"]
    E --> G
    F --> G
```

---

## Key Features

- **7-Class Skin Lesion Classification** — Uses a fine-tuned **EfficientNet-B0** model trained on dermoscopic images across 7 ISIC / HAM10000 categories.
- **4-Stream Clinical Ensemble (TTA)** — Combines original scaling (45%), center focal zoom (35%), Shades-of-Gray white-balance color constancy (12%), and CLAHE local contrast enhancement (8%) in a single batched pass.
- **Input Validation & Skin Detection** — Screens uploads to verify human skin and lesion presence before inference.
- **Explainable AI (Grad-CAM)** — Generates gradient-weighted class activation heatmaps overlaid on the lesion to highlight regions influencing the prediction (also includes an optional `shap` GradientExplainer helper).
- **Interactive Web Workstation** — Includes Cropper.js ROI selection, Grad-CAM split comparison view, top-3 differential diagnosis ranking, ABCDE morphological criteria, and clinical triage guidance.
- **Automated PDF Clinical Report** — Generates downloadable dermatopathology-style PDF reports in memory using **ReportLab** (zero server-side PDF storage).
- **Built-in Demo Samples** — Ships with 7 sample images in `frontend/demo_samples/` for quick testing.

---

## Supported Diagnostic Classes (ISIC / HAM10000)

1. Actinic keratoses (`akiec`)
2. Basal cell carcinoma (`bcc`)
3. Benign keratosis-like lesions (`bkl`)
4. Dermatofibroma (`df`)
5. Melanocytic nevi (`nv`)
6. Melanoma (`mel`)
7. Vascular lesions (`vasc`)

---

## Dataset

The full training dataset is **not** uploaded to this repository due to its size. You can download it from the official sources below:

- **HAM10000 Dataset (Kaggle):** https://www.kaggle.com/datasets/kmader/skin-cancer-mnist-ham10000
- **ISIC Archive:** https://www.isic-archive.com/

To retrain the model locally, organize the dataset into 7 class subdirectories inside a `dataset/` folder at the project root (ignored by `.gitignore`):

```text
dataset/
├── Actinic keratoses/
├── Basal cell carcinoma/
├── Benign keratosis-like lesions/
├── Dermatofibroma/
├── Melanocytic nevi/
├── Melanoma/
└── Vascular lesions/
```

---

## Model Architecture & Training

- **Backbone:** `EfficientNet-B0` (ImageNet pre-trained, input size `224 × 224 × 3`)
- **Classification Head:** `GlobalAveragePooling2D` → `Dropout(0.3)` → `Dense(7, softmax)`
- **Two-Phase Transfer Learning** (`models/train_efficientnet.py`):
  - **Phase 1 (Feature Extraction):** 15 epochs, frozen base, Adam (`lr = 1e-3`)
  - **Phase 2 (Fine-Tuning):** 10 epochs, top 40 convolutional layers unfrozen, Adam (`lr = 1e-5`)
- **Training Configuration:** 80/20 train/validation split, batch size `8`, class weighting for class imbalance, data augmentation (flips, rotation, zoom, contrast, brightness), `ReduceLROnPlateau`, `EarlyStopping`, and `ModelCheckpoint`.
- **Saved Weights:** `models/skin_disease_model.keras` (~16.4 MB, included in this repo so you can run the app immediately).

---

## Project Structure

```text
Major_Project/
├── backend/
│   ├── main.py                # FastAPI server, /predict & /api/generate-report endpoints, static UI mount
│   ├── clinical_pipeline.py   # 4-stream TTA ensemble (color constancy, CLAHE, center zoom)
│   ├── skin_detector.py       # Human skin & lesion presence validation
│   ├── xai_explainer.py       # Grad-CAM heatmap generation (+ optional SHAP helper)
│   ├── pdf_report.py          # ReportLab clinical PDF report generator
│   └── temp/                  # Temporary runtime directory (.gitkeep tracked)
├── frontend/
│   ├── index.html             # Clinical workstation UI
│   ├── style.css              # Light/dark theme & responsive layout
│   ├── script.js              # Cropper.js ROI, API calls, Grad-CAM viewer, PDF download
│   └── demo_samples/          # 7 sample lesion images (one per class)
├── models/
│   ├── train_efficientnet.py  # EfficientNet-B0 architecture & training script
│   └── skin_disease_model.keras # Pre-trained model weights
├── requirements.txt           # Python dependencies
├── .gitignore
└── README.md
```

---

## Getting Started (Local Setup)

### 1. Clone the repository
```bash
git clone https://github.com/Amith-Banakar/DermAI-Clinical-Workstation.git
cd DermAI-Clinical-Workstation
```

### 2. Create & activate a virtual environment
**Windows (PowerShell):**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the application
```bash
python backend/main.py
```
Or with Uvicorn:
```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

Open your browser at **http://127.0.0.1:8000** (API docs available at **http://127.0.0.1:8000/docs**).

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/predict` | Accepts an uploaded image (`multipart/form-data`), validates skin/lesion presence, runs the 4-stream EfficientNet-B0 ensemble, and returns top-3 differential diagnoses plus base64 Grad-CAM overlay. |
| `POST` | `/api/generate-report` | Generates and returns a downloadable clinical PDF report (`application/pdf`) using ReportLab. |

---

## Tech Stack

- **Deep Learning:** TensorFlow / Keras, EfficientNet-B0, OpenCV, NumPy
- **Explainable AI:** Grad-CAM *(plus optional SHAP helper)*
- **Backend:** FastAPI, Uvicorn, Pydantic, ReportLab, Pillow
- **Frontend:** HTML5, CSS3, Vanilla JavaScript, Cropper.js

---

## Retraining the Model (Optional)

With the dataset placed in `dataset/` as shown above:
```bash
python models/train_efficientnet.py
```
The best checkpoint is saved to `models/skin_disease_model.keras`.

---

## Screenshots

### 1. Specimen Intake & Benchmark Case Studies
<img width="601" height="342" alt="image" src="https://github.com/user-attachments/assets/b7a20df8-2eb8-450b-9305-42faca9336b4" />
<!-- Paste/drag screenshot 1 here in GitHub's README editor -->

### 2. Region of Interest (ROI) Demarcation
<img width="602" height="342" alt="image" src="https://github.com/user-attachments/assets/ffd0adf5-1d8d-42dd-b3d0-a5870708226a" />
<!-- Paste/drag screenshot 2 here in GitHub's README editor -->

### 3. Multi-Stream Neural Inference Pipeline
<img width="602" height="339" alt="image" src="https://github.com/user-attachments/assets/1d1a68b7-5a9f-4514-81a9-f82c40726a5f" />
<!-- Paste/drag screenshot 3 here in GitHub's README editor -->

### 4. Differential Diagnosis, Grad-CAM XAI Split View & ABCDE Criteria
<img width="602" height="503" alt="image" src="https://github.com/user-attachments/assets/84ef9325-0778-4680-af48-ba916adb3f67" />
<!-- Paste/drag screenshot 4 here in GitHub's README editor -->

### 5. Automated Clinical PDF Report
<img width="542" height="706" alt="image" src="https://github.com/user-attachments/assets/c1b01ed3-ab2d-421e-b98b-3faef8b44c98" />
<!-- Paste/drag screenshot 5 here in GitHub's README editor -->

---

## Quick Testing with Built-in Samples

After starting the server, open **http://127.0.0.1:8000** and upload any of the 7 sample images located in `frontend/demo_samples/` (one sample for each ISIC/HAM10000 class) to test classification, Grad-CAM visualization, and PDF report export immediately.

---

## Citation / Dataset Attribution

If you use the HAM10000 dataset referenced by this project, please cite:
- Tschandl, P., Rosendahl, C., & Kittler, H. (2018). *The HAM10000 dataset, a large collection of multi-source dermatoscopic images of common pigmented skin lesions.* Scientific Data, 5, 180161.

---

## Future Improvements

- Add evaluation metrics report (confusion matrix, precision/recall, ROC-AUC curves)
- Add automated unit/API tests (`pytest`)
- Add Dockerfile & cloud deployment config (e.g., Hugging Face Spaces / Render)
- Support automated lesion segmentation (U-Net) alongside manual ROI cropping

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## Author

- **Amith Banakar** — [@Amith-Banakar](https://github.com/Amith-Banakar)
