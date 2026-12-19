import cv2
import numpy as np

def is_human_skin(image_input, threshold=0.10):
    """
    Detects if the image primarily contains human skin.
    Accepts either an image file path (str) or an in-memory image array (numpy.ndarray).
    Uses HSV & YCrCb color space thresholding.
    Returns True if skin pixel ratio is above the threshold (default 5%), False otherwise.
    """
    if isinstance(image_input, str):
        img = cv2.imread(image_input)
    else:
        img = image_input

    if img is None:
        return False
        
    # Resize for faster processing
    img = cv2.resize(img, (256, 256))
    
    # Convert to HSV color space
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    lower_skin_hsv = np.array([0, 20, 70], dtype=np.uint8)
    upper_skin_hsv = np.array([20, 255, 255], dtype=np.uint8)
    mask_hsv = cv2.inRange(hsv, lower_skin_hsv, upper_skin_hsv)

    # Convert to YCrCb color space
    # OpenCV order is Y, Cr, Cb
    # Standard skin bounds: Cr is 133-173, Cb is 77-127
    ycrcb = cv2.cvtColor(img, cv2.COLOR_BGR2YCrCb)
    lower_skin_ycrcb = np.array([0, 133, 77], dtype=np.uint8)
    upper_skin_ycrcb = np.array([255, 173, 127], dtype=np.uint8)
    mask_ycrcb = cv2.inRange(ycrcb, lower_skin_ycrcb, upper_skin_ycrcb)
    
    # Extract skin mask by combining either conditions (covers fair dermoscopy & diverse skin types)
    mask = cv2.bitwise_or(mask_hsv, mask_ycrcb)
    
    # Apply morphological operations to remove noise
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mask = cv2.erode(mask, kernel, iterations=1)
    mask = cv2.dilate(mask, kernel, iterations=1)
    
    # Calculate percentage of skin pixels
    skin_pixels = cv2.countNonZero(mask)
    total_pixels = mask.shape[0] * mask.shape[1]
    
    skin_ratio = skin_pixels / total_pixels
    
    return skin_ratio >= 0.05 # Reduced to 5% to account for small lesions or portraits

def check_lesion_presence(image_input):
    """
    Evaluates whether an image contains human skin and exhibits distinct lesion/spot characteristics
    (e.g., color variance, localized pigment cluster, or contrast differential) versus uniform blank healthy skin.
    
    Returns:
        (is_valid: bool, reason_code: str, message: str)
        reason_code can be: 'valid_lesion', 'non_skin', 'blank_skin'
    """
    if isinstance(image_input, str):
        img = cv2.imread(image_input)
    else:
        img = image_input

    if img is None:
        return False, "invalid_image", "Failed to decode image data."

    # 1. Verify human skin presence
    if not is_human_skin(img):
        return False, "non_skin", "The uploaded image does not appear to contain human skin tissue. Please upload a clear picture of a skin lesion."

    # 2. Analyze color variance and texture for lesion presence
    img_resized = cv2.resize(img, (256, 256))
    gray = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)
    lab = cv2.cvtColor(img_resized, cv2.COLOR_BGR2LAB)
    
    # Calculate luminance standard deviation & color standard deviation
    l_std = float(np.std(lab[:, :, 0]))
    gray_std = float(np.std(gray))
    
    # Check center (focal spot) vs periphery (surrounding skin) contrast
    h, w = gray.shape
    center_roi = gray[int(h * 0.3):int(h * 0.7), int(w * 0.3):int(w * 0.7)]
    
    border_mask = np.ones((h, w), dtype=bool)
    border_mask[int(h * 0.2):int(h * 0.8), int(w * 0.2):int(w * 0.8)] = False
    border_pixels = gray[border_mask]
    
    contrast_diff = abs(float(np.mean(border_pixels)) - float(np.mean(center_roi)))

    # Conservative threshold: completely flat, uniform healthy skin with no mark, spot, or pigment change
    if l_std < 4.5 and gray_std < 4.5 and contrast_diff < 3.5:
        return (
            False,
            "blank_skin",
            "No distinct skin lesion, mole, or spot was detected in this image. It appears to be uniform normal skin. Please upload or crop closely around a specific skin spot or lesion."
        )

    return True, "valid_lesion", "Valid skin lesion detected."

