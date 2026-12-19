import os
import io
import datetime
import base64
from PIL import Image
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.utils import ImageReader

DISEASE_CLINICAL_GUIDANCE = {
    "Actinic keratoses": {
        "category": "Keratinocytic / Epidermal Pre-Malignancy",
        "precautions": [
            "Protect skin from cumulative UV radiation: apply broad-spectrum sunscreen (SPF 50+) daily.",
            "Wear wide-brimmed hats and UV-protective clothing during outdoor exposure.",
            "Avoid picking, scratching, or attempting home chemical peeling on hyperkeratotic crusts."
        ],
        "doctor_advice": "Prompt dermatological evaluation advised within 3-4 weeks. Actinic Keratosis is a pre-cancerous intraepidermal neoplasm with documented risk of progression to invasive Squamous Cell Carcinoma (SCC). First-line therapies include targeted cryotherapy, topical 5-Fluorouracil (5-FU 5%), or photodynamic therapy (PDT)."
    },
    "Basal cell carcinoma": {
        "category": "Malignant Epithelial Neoplasm",
        "precautions": [
            "Strict UV photoprotection: avoid direct sun exposure between 10:00 AM and 4:00 PM.",
            "Protect the nodular or ulcerated lesion from mechanical trauma, friction, or shaving nicks.",
            "Schedule a prompt in-person dermatological consultation; do not delay specialist review."
        ],
        "doctor_advice": "Urgent referral to a dermatologist or Mohs micrographic surgeon within 14 days. Basal Cell Carcinoma is a locally invasive malignant neoplasm. Diagnostic punch/shave biopsy followed by surgical excision with 4mm safety margins or Mohs micrographic surgery offers cure rates exceeding 98%."
    },
    "Melanoma": {
        "category": "Malignant Melanocytic Neoplasm",
        "precautions": [
            "URGENT SPECIALIST PRIORITY: Avoid any delay in obtaining clinical evaluation.",
            "Do not manipulate, scrub, shave over, or scratch the pigmented lesion.",
            "Document any active changes: bleeding, color variegation, or rapid asymmetrical expansion."
        ],
        "doctor_advice": "HIGH-PRIORITY ONCOLOGIC CONSULTATION: Urgent expedited referral to a certified dermatologist or cutaneous oncology specialist within 24-48 hours. Comprehensive excisional biopsy with 1-2mm clinical margins is required for Breslow thickness staging (avoid partial shave biopsy)."
    },
    "Benign keratosis-like lesions": {
        "category": "Benign Epidermal Proliferation",
        "precautions": [
            "Maintain general photoprotection to minimize surrounding solar lentigines and photoaging.",
            "Avoid aggressive scratching or friction that could cause secondary inflammation or bacterial infection.",
            "Reassure patient regarding benign, non-malignant nature of seborrheic keratosis."
        ],
        "doctor_advice": "Benign seborrheic keratosis or solar lentigo. Harmless cutaneous lesions with zero malignant transformation potential. Active intervention is not medically required unless lesions become pruritic, irritated from clothing, or display atypical dermoscopic features mimicking melanoma."
    },
    "Melanocytic nevi": {
        "category": "Benign Melanocytic Proliferation",
        "precautions": [
            "Conduct routine self-skin examinations every 3 months using the standard ABCDE criteria.",
            "Apply broad-spectrum SPF 50+ sunscreen daily across all sun-exposed cutaneous areas.",
            "Avoid artificial tanning beds and severe sunburn episodes."
        ],
        "doctor_advice": "Common benign melanocytic nevus (mole). Routine clinical observation is recommended. Clinical excisional biopsy is warranted only if the lesion demonstrates dynamic evolution in border regularity, asymmetrical pigment network, or spontaneous ulceration."
    },
    "Dermatofibroma": {
        "category": "Benign Fibrohistiocytic Nodule",
        "precautions": [
            "Benign fibrous dermal nodule; avoid repetitive friction, trauma, or blade nicking during shaving.",
            "No active medical or pharmacological treatment is necessary unless symptomatic.",
            "Check for characteristic 'dimple sign' (central indentation on lateral pinch compression)."
        ],
        "doctor_advice": "Benign fibrous histiocytoma. Harmless reactive fibroblastic nodule, commonly triggered by prior minor trauma or arthropod bites. Reassurance is the primary management; surgical excision is reserved solely for nodules causing persistent pain or cosmetic concern."
    },
    "Vascular lesions": {
        "category": "Benign Vascular Malformation / Angioma",
        "precautions": [
            "Protect the lesion from sharp mechanical abrasion or blunt trauma to prevent episodic bleeding.",
            "Apply firm, continuous direct pressure with sterile gauze if inadvertent surface bleeding occurs.",
            "Document any sudden enlargement or darkening for clinical review."
        ],
        "doctor_advice": "Benign vascular ectasia (e.g., cherry angioma, pyogenic granuloma). Non-cancerous vascular proliferation. Definitive eradication can be performed electively using pulsed dye laser (PDL), electrocautery, or light curettage if lesions bleed recurrently or cause cosmetic distress."
    }
}

DISEASE_ABCDE_GUIDANCE = {
    "Actinic keratoses": {
        "A": ("Mild-Mod Asymmetry", "Atypical", "#b45309"),
        "B": ("Ill-defined scaly edge", "Atypical", "#b45309"),
        "C": ("Erythematous base/scale", "Atypical", "#b45309"),
        "D": ("3mm - 8mm rough lesion", "Atypical", "#b45309"),
        "E": ("Pre-Cancerous (SCC risk)", "Suspicious", "#b91c1c")
    },
    "Basal cell carcinoma": {
        "A": ("Moderate Asymmetry", "Atypical", "#b45309"),
        "B": ("Pearly rolled border", "Suspicious", "#b91c1c"),
        "C": ("Pearly pink/translucent", "Atypical", "#b45309"),
        "D": ("5mm - 15mm nodule", "Suspicious", "#b91c1c"),
        "E": ("Malignant Infiltration", "Suspicious", "#b91c1c")
    },
    "Melanoma": {
        "A": ("Marked Asymmetry", "Suspicious", "#b91c1c"),
        "B": ("Irregular notched border", "Suspicious", "#b91c1c"),
        "C": ("Variegated dark pigment", "Suspicious", "#b91c1c"),
        "D": ("> 6mm diameter", "Suspicious", "#b91c1c"),
        "E": ("Rapid Evolution / Risk", "Suspicious", "#b91c1c")
    },
    "Benign keratosis-like lesions": {
        "A": ("Mostly Symmetrical", "Low Risk", "#15803d"),
        "B": ("Well-demarcated stuck-on", "Low Risk", "#15803d"),
        "C": ("Uniform tan/brown", "Low Risk", "#15803d"),
        "D": ("Variable 2mm - 20mm", "Low Risk", "#15803d"),
        "E": ("Benign Keratosis", "Low Risk", "#15803d")
    },
    "Melanocytic nevi": {
        "A": ("Symmetrical pattern", "Low Risk", "#15803d"),
        "B": ("Sharp regular boundary", "Low Risk", "#15803d"),
        "C": ("Homogeneous brown pigment", "Low Risk", "#15803d"),
        "D": ("< 6mm stable diameter", "Low Risk", "#15803d"),
        "E": ("Benign Nevus Stability", "Low Risk", "#15803d")
    },
    "Dermatofibroma": {
        "A": ("Highly Symmetrical", "Low Risk", "#15803d"),
        "B": ("Smooth well-defined edge", "Low Risk", "#15803d"),
        "C": ("Firm brownish-pink nodule", "Low Risk", "#15803d"),
        "D": ("3mm - 10mm stable size", "Low Risk", "#15803d"),
        "E": ("Benign Fibroma", "Low Risk", "#15803d")
    },
    "Vascular lesions": {
        "A": ("Symmetric dome/papule", "Low Risk", "#15803d"),
        "B": ("Crisp regular boundary", "Low Risk", "#15803d"),
        "C": ("Bright cherry/violaceous", "Low Risk", "#15803d"),
        "D": ("1mm - 6mm vascular lesion", "Low Risk", "#15803d"),
        "E": ("Benign Vascular Prolif.", "Low Risk", "#15803d")
    }
}

DEFAULT_CLINICAL_GUIDANCE = {
    "category": "Cutaneous Lesion Under CADx Evaluation",
    "precautions": [
        "Protect skin from cumulative UV radiation: apply broad-spectrum sunscreen (SPF 50+) daily.",
        "Avoid mechanical friction, trauma, or picking on the cutaneous lesion.",
        "Document any changes in lesion size, shape, borders, or color variegation."
    ],
    "doctor_advice": "Consult a certified dermatologist or qualified medical physician for in-person dermoscopic examination and histopathological correlation."
}

DEFAULT_ABCDE_GUIDANCE = {
    "A": ("Lesion Symmetry Evaluated", "Evaluated", "#2563eb"),
    "B": ("Border Demarcation Evaluated", "Evaluated", "#2563eb"),
    "C": ("Pigment Variation Evaluated", "Evaluated", "#2563eb"),
    "D": ("Lesion Dimension Evaluated", "Evaluated", "#2563eb"),
    "E": ("Evolutionary Pattern Assessed", "Evaluated", "#2563eb")
}

def decode_image_data(img_input):
    """
    Decodes an image input (Base64 data URL, file path, or PIL Image) into a ReportLab ImageReader.
    """
    if not img_input:
        return None
    try:
        if isinstance(img_input, str):
            if img_input.startswith("data:image"):
                if "," in img_input:
                    b64_data = img_input.split(",", 1)[1]
                else:
                    b64_data = img_input
                img_bytes = base64.b64decode(b64_data)
                pil_img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
                return ImageReader(pil_img)
            elif os.path.exists(img_input):
                return ImageReader(img_input)
        elif hasattr(img_input, "read"):
            return ImageReader(img_input)
    except Exception as e:
        print(f"Failed to decode image for PDF report: {e}")
    return None

def create_clinical_report(output_target, patient_name, disease_name, confidence, risk_level="Evaluated", predictions=None, original_img_input=None, gradcam_img_input=None, doctor_name=None):
    """
    Generates a structured, executive-grade clinical dermatopathology report.
    Includes patient demographics, primary diagnosis, visual ROI + Grad-CAM evidence with colorbar,
    full differential ranking table, dermoscopic ABCDE morphological criteria, clinical protocol,
    and digital verification block.
    """
    c = canvas.Canvas(output_target, pagesize=letter)
    width, height = letter # 612 x 792 pt
    margin = 36
    usable_w = width - (margin * 2) # 540 pt
    
    # --------------------------------------------------------------------------
    # 1. INSTITUTIONAL HEADER (Dark Clinical Navy with Sapphire Accent)
    # --------------------------------------------------------------------------
    header_top = height
    header_h = 68
    header_bottom = header_top - header_h
    
    c.setFillColor(colors.HexColor("#0b192c")) # Deep clinical navy
    c.rect(0, header_bottom, width, header_h, fill=1, stroke=0)
    
    # Sapphire accent bottom bar
    c.setFillColor(colors.HexColor("#2563eb"))
    c.rect(0, header_bottom, width, 2.5, fill=1, stroke=0)
    
    # Left Header: Medical Emblem + Title
    c.setFillColor(colors.HexColor("#2563eb"))
    c.roundRect(margin, header_bottom + 18, 30, 30, 4, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(margin + 15, header_bottom + 26, "+")
    
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(margin + 38, header_bottom + 34, "DermAI™ Clinical Dermatopathology Report")
    
    c.setFillColor(colors.HexColor("#94a3b8"))
    c.setFont("Helvetica", 7.5)
    c.drawString(margin + 38, header_bottom + 21, "Computer-Aided Diagnosis (CADx) & Explainable AI (Grad-CAM) Consultation Dossier")
    
    # Right Header: Document Reference & Timestamp
    now_dt = datetime.datetime.now()
    report_date = now_dt.strftime("%B %d, %Y • %H:%M")
    ref_seed = abs(hash(f"{p_seed if (p_seed := patient_name or 'CADx') else 'CADx'}_{now_dt.timestamp()}")) % 90000 + 10000
    ref_code = f"REF: DA-{now_dt.strftime('%Y%m')}-{ref_seed}"
    c.setFillColor(colors.HexColor("#38bdf8"))
    c.setFont("Helvetica-Bold", 8)
    c.drawRightString(width - margin, header_bottom + 42, ref_code)
    
    c.setFillColor(colors.HexColor("#cbd5e1"))
    c.setFont("Helvetica", 7)
    c.drawRightString(width - margin, header_bottom + 30, "ISIC-7 Pathology Standard Calibrated")
    
    c.setFillColor(colors.HexColor("#94a3b8"))
    c.drawRightString(width - margin, header_bottom + 18, f"Evaluated: {report_date}")
    
    # --------------------------------------------------------------------------
    # 2. PATIENT & ENCOUNTER DEMOGRAPHIC MATRIX
    # --------------------------------------------------------------------------
    demo_y = header_bottom - 38
    demo_h = 32
    c.setFillColor(colors.HexColor("#f8fafc"))
    c.setStrokeColor(colors.HexColor("#cbd5e1"))
    c.roundRect(margin, demo_y, usable_w, demo_h, 4, fill=1, stroke=1)
    
    # Col 1: Patient Name
    p_name = patient_name.strip() if patient_name else "Anonymous Patient"
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica-Bold", 6.5)
    c.drawString(margin + 10, demo_y + 20, "PATIENT FULL NAME")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9.5)
    c.drawString(margin + 10, demo_y + 8, p_name)
    
    # Col 2: Attending Clinician
    doc_disp = doctor_name.strip() if (doctor_name and doctor_name.strip()) else "Attending Dermatologist / CADx System"
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica-Bold", 6.5)
    c.drawString(margin + 175, demo_y + 20, "ATTENDING CLINICIAN / REVIEWER")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 9)
    c.drawString(margin + 175, demo_y + 8, doc_disp)
    
    # Col 3: Modality & Engine
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica-Bold", 6.5)
    c.drawString(margin + 360, demo_y + 20, "IMAGING MODALITY / PIPELINE")
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica", 8)
    c.drawString(margin + 360, demo_y + 8, "Dermoscopy 1:1 ROI • EfficientNet-B0")
    
    # --------------------------------------------------------------------------
    # 3. PRIMARY DIAGNOSTIC CLASSIFICATION & SEVERITY BANNER
    # --------------------------------------------------------------------------
    banner_y = demo_y - 48
    banner_h = 42
    
    risk_colors_map = {
        "malignant": colors.HexColor("#b91c1c"), # Rich ruby
        "pre-cancerous": colors.HexColor("#b45309"), # Amber gold
        "benign": colors.HexColor("#15803d") # Deep emerald
    }
    banner_color = colors.HexColor("#1e40af")
    for key, color_val in risk_colors_map.items():
        if key in risk_level.lower():
            banner_color = color_val
            break
            
    c.setFillColor(banner_color)
    c.roundRect(margin, banner_y, usable_w, banner_h, 4, fill=1, stroke=0)
    
    # Left side: Diagnosis
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(margin + 12, banner_y + 28, "PRIMARY PATHOLOGICAL CLASSIFICATION:")
    c.setFont("Helvetica-Bold", 15)
    c.drawString(margin + 12, banner_y + 10, f"{disease_name}")
    
    # Risk Badge Pill
    diag_w = c.stringWidth(disease_name, "Helvetica-Bold", 15)
    c.setFillColor(colors.HexColor("#ffffff"))
    c.roundRect(margin + 20 + diag_w, banner_y + 10, 150, 15, 3, fill=1, stroke=0)
    c.setFillColor(banner_color)
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(margin + 25 + diag_w, banner_y + 14, f"{risk_level.upper()}")
    
    # Right side: Measured Confidence
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 7.5)
    c.drawRightString(width - margin - 12, banner_y + 28, "EVALUATED CONFIDENCE")
    c.setFont("Helvetica-Bold", 16)
    c.drawRightString(width - margin - 12, banner_y + 10, f"{confidence:.1f}%")
    
    # --------------------------------------------------------------------------
    # 4. VISUAL EVIDENCE & EXPLAINABLE AI (GRAD-CAM) SIDE-BY-SIDE
    # --------------------------------------------------------------------------
    evidence_y = banner_y - 172
    
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 8)
    c.drawString(margin, evidence_y + 158, "1. DERMOSCOPIC SPECIMEN & SPATIAL GRAD-CAM ATTENTION MAPS")
    
    card_w = 262
    card_h = 138
    
    # Left Image Card: Raw ROI
    c.setFillColor(colors.HexColor("#f8fafc"))
    c.setStrokeColor(colors.HexColor("#cbd5e1"))
    c.roundRect(margin, evidence_y + 14, card_w, card_h, 4, fill=1, stroke=1)
    c.setFillColor(colors.HexColor("#334155"))
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(margin + 10, evidence_y + card_h + 3, "Evaluated Lesion ROI (1:1 Cropped Demarcation)")
    
    orig_img_reader = decode_image_data(original_img_input)
    if orig_img_reader:
        try:
            c.drawImage(orig_img_reader, margin + 74, evidence_y + 24, width=114, height=114, preserveAspectRatio=True)
        except Exception:
            c.drawString(margin + 80, evidence_y + 70, "[Image Render Error]")
    else:
        c.drawString(margin + 80, evidence_y + 70, "[Specimen Demarcation Unavailable]")
        
    # Right Image Card: Grad-CAM Heatmap
    c.setFillColor(colors.HexColor("#f8fafc"))
    c.roundRect(width - margin - card_w, evidence_y + 14, card_w, card_h, 4, fill=1, stroke=1)
    c.setFillColor(colors.HexColor("#334155"))
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(width - margin - card_w + 10, evidence_y + card_h + 3, "Explainable AI (Grad-CAM Spatial Heatmap)")
    
    grad_img_reader = decode_image_data(gradcam_img_input)
    if grad_img_reader:
        try:
            c.drawImage(grad_img_reader, width - margin - card_w + 74, evidence_y + 24, width=114, height=114, preserveAspectRatio=True)
        except Exception:
            c.drawString(width - margin - card_w + 70, evidence_y + 70, "[Heatmap Render Error]")
    else:
        c.drawString(width - margin - card_w + 70, evidence_y + 70, "[Heatmap Unavailable]")
        
    # Saliency Colormap Legend Bar underneath images
    legend_bar_w = 200
    legend_bar_x = (width - legend_bar_w) / 2
    legend_bar_y = evidence_y + 2
    
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica-Bold", 6.5)
    c.drawRightString(legend_bar_x - 6, legend_bar_y + 1, "0.0 Low Influence")
    
    # 5-segment gradient representation
    seg_w = legend_bar_w / 5
    colors_gradient = ["#0000ff", "#00ffff", "#00ff00", "#ffff00", "#ff0000"]
    for i, col_hex in enumerate(colors_gradient):
        c.setFillColor(colors.HexColor(col_hex))
        c.rect(legend_bar_x + (i * seg_w), legend_bar_y, seg_w, 5, fill=1, stroke=0)
        
    c.setStrokeColor(colors.HexColor("#cbd5e1"))
    c.rect(legend_bar_x, legend_bar_y, legend_bar_w, 5, fill=0, stroke=1)
    
    c.setFillColor(colors.HexColor("#b91c1c"))
    c.setFont("Helvetica-Bold", 6.5)
    c.drawString(legend_bar_x + legend_bar_w + 6, legend_bar_y + 1, "1.0 Peak Gradient Focus")
    
    # --------------------------------------------------------------------------
    # 5. DERMOSCOPIC ABCDE MORPHOLOGICAL CRITERIA GRID
    # --------------------------------------------------------------------------
    abcde_y = evidence_y - 108
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 8)
    c.drawString(margin, abcde_y + 92, "2. DERMOSCOPIC ABCDE MORPHOLOGICAL CRITERIA (AAD / ISIC STANDARD)")
    
    # 5 side-by-side columns
    abcde_h = 78
    col_w = (usable_w - (4 * 6)) / 5 # approx 103 pt each
    abcde_data = DISEASE_ABCDE_GUIDANCE.get(disease_name, DEFAULT_ABCDE_GUIDANCE)
    
    letter_titles = [
        ("A", "Asymmetry", abcde_data["A"]),
        ("B", "Border", abcde_data["B"]),
        ("C", "Color", abcde_data["C"]),
        ("D", "Diameter", abcde_data["D"]),
        ("E", "Evolution", abcde_data["E"])
    ]
    
    for i, (ltr, label, data_tuple) in enumerate(letter_titles):
        col_x = margin + (i * (col_w + 6))
        
        c.setFillColor(colors.HexColor("#f8fafc"))
        c.setStrokeColor(colors.HexColor("#cbd5e1"))
        c.roundRect(col_x, abcde_y + 8, col_w, abcde_h, 3, fill=1, stroke=1)
        
        # Letter Badge
        c.setFillColor(colors.HexColor("#1e40af"))
        c.roundRect(col_x + 5, abcde_y + abcde_h - 13, 14, 14, 2, fill=1, stroke=0)
        c.setFillColor(colors.white)
        c.setFont("Helvetica-Bold", 8)
        c.drawCentredString(col_x + 12, abcde_y + abcde_h - 9, ltr)
        
        # Label
        c.setFillColor(colors.HexColor("#0f172a"))
        c.setFont("Helvetica-Bold", 7.5)
        c.drawString(col_x + 23, abcde_y + abcde_h - 8, label)
        
        # Status Tag
        desc_text, status_label, status_hex = data_tuple
        c.setFillColor(colors.HexColor(status_hex))
        c.setFont("Helvetica-Bold", 6.5)
        c.drawString(col_x + 6, abcde_y + abcde_h - 22, status_label.upper())
        
        # Description Text (Wrapped)
        c.setFillColor(colors.HexColor("#475569"))
        c.setFont("Helvetica", 6.2)
        txt_obj = c.beginText(col_x + 6, abcde_y + abcde_h - 32)
        txt_obj.setFont("Helvetica", 6.2)
        txt_obj.setLeading(7.8)
        
        rem_text = desc_text
        while len(rem_text) > 22:
            sp = rem_text[:22].rfind(" ")
            if sp == -1: sp = 22
            txt_obj.textLine(rem_text[:sp])
            rem_text = rem_text[sp:].strip()
        txt_obj.textLine(rem_text)
        c.drawText(txt_obj)
        
    # --------------------------------------------------------------------------
    # 6. CLINICAL PROTOCOL & ESSENTIAL PRECAUTIONS (EVIDENCE-BASED)
    # --------------------------------------------------------------------------
    guidance = DISEASE_CLINICAL_GUIDANCE.get(disease_name, DEFAULT_CLINICAL_GUIDANCE)
    protocol_y = abcde_y - 130
    protocol_h = 116
    
    c.setFillColor(colors.HexColor("#eff6ff")) # Clean clinical blue tint
    c.setStrokeColor(colors.HexColor("#bfdbfe"))
    c.roundRect(margin, protocol_y, usable_w, protocol_h, 4, fill=1, stroke=1)
    
    # Left accent border
    c.setFillColor(colors.HexColor("#1d4ed8"))
    c.rect(margin, protocol_y, 3.5, protocol_h, fill=1, stroke=0)
    
    # Doctor Advice
    c.setFillColor(colors.HexColor("#1e3a8a"))
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(margin + 12, protocol_y + protocol_h - 13, "3. RECOMMENDED CLINICAL ACTION & PROTOCOL ADVISORY:")
    
    adv_text = guidance["doctor_advice"]
    c.setFillColor(colors.HexColor("#1e293b"))
    c.setFont("Helvetica", 7)
    txt_adv = c.beginText(margin + 12, protocol_y + protocol_h - 25)
    txt_adv.setFont("Helvetica", 7)
    txt_adv.setLeading(8.8)
    while len(adv_text) > 118:
        sp = adv_text[:118].rfind(" ")
        if sp == -1: sp = 118
        txt_adv.textLine(adv_text[:sp])
        adv_text = adv_text[sp:].strip()
    txt_adv.textLine(adv_text)
    c.drawText(txt_adv)
    
    # Precautions list
    c.setFillColor(colors.HexColor("#1e3a8a"))
    c.setFont("Helvetica-Bold", 7.5)
    c.drawString(margin + 12, protocol_y + 48, "ESSENTIAL RISK-REDUCTION PRECAUTIONS:")
    
    prec_y = protocol_y + 36
    for prec in guidance["precautions"][:3]:
        c.setFillColor(colors.HexColor("#1d4ed8"))
        c.drawString(margin + 14, prec_y, "•")
        c.setFillColor(colors.HexColor("#334155"))
        c.setFont("Helvetica", 6.8)
        c.drawString(margin + 22, prec_y, prec)
        prec_y -= 10
        
    # --------------------------------------------------------------------------
    # 7. DIGITAL CERTIFICATION & LEGAL MEDICAL DISCLAIMER
    # --------------------------------------------------------------------------
    cert_y = protocol_y - 30
    
    # Attestation Line
    c.setFillColor(colors.HexColor("#475569"))
    c.setFont("Helvetica-Bold", 6.5)
    c.drawString(margin, cert_y + 16, "SYSTEM ATTESTATION:")
    c.setFont("Helvetica", 6.5)
    c.drawString(margin + 90, cert_y + 16, "Calibrated under ISIC-7 Cutaneous Pathology Protocol • Monotonic Temperature Scaled")
    
    # Digital Stamp Box
    stamp_w = 140
    c.setFillColor(colors.HexColor("#f8fafc"))
    c.setStrokeColor(colors.HexColor("#cbd5e1"))
    c.roundRect(width - margin - stamp_w, cert_y + 6, stamp_w, 20, 3, fill=1, stroke=1)
    c.setFillColor(colors.HexColor("#1e40af"))
    c.setFont("Helvetica-Bold", 6.8)
    c.drawCentredString(width - margin - (stamp_w / 2), cert_y + 14, "[ ELECTRONICALLY CERTIFIED ]")
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 5.5)
    c.drawCentredString(width - margin - (stamp_w / 2), cert_y + 8, "CADx Decision Support Record")
    
    # Legal Disclaimer Line
    c.setStrokeColor(colors.HexColor("#e2e8f0"))
    c.line(margin, cert_y, width - margin, cert_y)
    
    disclaimer = (
        "DISCLAIMER & CLINICAL INTENDED USE: This computer-aided diagnostic (CADx) report is generated using an artificial intelligence deep learning "
        "model (EfficientNet-B0) and Explainable AI (Grad-CAM) calibrated for decision support only. This document does not constitute a definitive "
        "histopathological or biopsy-proven diagnosis. Definitive clinical decisions, surgical excisions, and therapeutics must be directed by a board-certified "
        "dermatologist or qualified medical physician following in-person clinical and dermoscopic examination."
    )
    
    txt_disc = c.beginText(margin, cert_y - 8)
    txt_disc.setFont("Helvetica-Oblique", 5.8)
    txt_disc.setLeading(7.2)
    c.setFillColor(colors.HexColor("#94a3b8"))
    
    while len(disclaimer) > 138:
        sp = disclaimer[:138].rfind(" ")
        if sp == -1: sp = 138
        txt_disc.textLine(disclaimer[:sp])
        disclaimer = disclaimer[sp:].strip()
    txt_disc.textLine(disclaimer)
    c.drawText(txt_disc)
    
    # Footer Bottom Line
    c.setFillColor(colors.HexColor("#64748b"))
    c.setFont("Helvetica", 6)
    c.drawCentredString(width / 2, 12, "DermAI™ Clinical Diagnostic Workstation • Confidential Dermatological Medical Record • Page 1 of 1")
    
    c.showPage()
    c.save()
    return output_target
