
"""
Flask API to perform ID card detection and send email notifications.
Run separately with: python backend.py
"""

import json
import os
import cv2
import numpy as np
import base64
import smtplib
import mimetypes
from email.message import EmailMessage
from flask import Flask, jsonify, request
from dotenv import load_dotenv
import io
from PIL import Image
from datetime import datetime

# --- Setup ---
load_dotenv()
app = Flask(__name__)
BASE = os.path.dirname(__file__)
VIO_FILE = os.path.join(BASE, "violations.json")

# --- Violation Data Management ---
def read_violations():
    if not os.path.exists(VIO_FILE):
        return []
    try:
        with open(VIO_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, FileNotFoundError):
        return []

def write_violations(data):
    with open(VIO_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)

# --- Email Sending Logic ---
EMAIL_HOST = os.getenv("EMAIL_HOST")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", 587))
EMAIL_SENDER = os.getenv("EMAIL_SENDER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
EMAIL_RECEIVER = os.getenv("EMAIL_RECEIVER")

def send_violation_email(student_info: dict, timestamp: str, image_data_uri: str):
    if not EMAIL_SENDER or not EMAIL_PASSWORD or not EMAIL_RECEIVER:
        print("[email] SMTP not configured. Skip sending email.")
        return False

    name = student_info.get("name") if student_info else "Unidentified Student"
    reg = student_info.get("reg_no") if student_info else "Unknown"

    subject = f"Disciplinary Alert – Student without ID Card ({name})"
    body = f"""Disciplinary Alert - Missing ID Card

Name: {name}
Reg No: {reg}
Time: {timestamp}
Violation: No ID Card

This is an automated alert (prototype).
"""

    msg = EmailMessage()
    msg["From"] = EMAIL_SENDER
    msg["To"] = EMAIL_RECEIVER
    msg["Subject"] = subject
    msg.set_content(body)

    # Attach image from data URI
    try:
        header, encoded = image_data_uri.split(",", 1)
        image_data = base64.b64decode(encoded)
        maintype, subtype = header.split(';')[0].split(':')[1].split('/')
        msg.add_attachment(image_data, maintype=maintype, subtype=subtype, filename="violation.jpg")
    except Exception as e:
        print(f"[email] Failed to attach image from data URI: {e}")


    try:
        with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(EMAIL_SENDER, EMAIL_PASSWORD)
            server.send_message(msg)
        print(f"[email] Sent alert for {name}")
        return True
    except Exception as e:
        print("[email] Failed to send email:", e)
        return False

# --- ID Card Detection Logic ---
def detect_id_in_chest(frame, person_box, min_area_ratio=0.0008):
    x1, y1, x2, y2 = map(int, person_box)
    h = y2 - y1
    w = x2 - x1
    cy1 = y1 + int(0.45 * h)
    cy2 = y1 + int(0.85 * h)
    cx1 = x1 + int(0.15 * w)
    cx2 = x2 - int(0.15 * w)
    cy1 = max(cy1, 0)
    cy2 = min(cy2, frame.shape[0])

    crop = frame[cy1:cy2, cx1:cx2]
    if crop.size == 0:
        return False, crop

    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blur, threshold1=40, threshold2=120)
    kernel = np.ones((3, 3), np.uint8)
    dil = cv2.dilate(edges, kernel, iterations=1)
    contours, _ = cv2.findContours(dil, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    img_area = frame.shape[0] * frame.shape[1]
    found = False
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < img_area * min_area_ratio:
            continue
        epsilon = 0.02 * cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, epsilon, True)
        if 4 <= len(approx) <= 6:
            rx, ry, rw, rh = cv2.boundingRect(approx)
            ar = rw / (rh + 1e-6)
            if 0.6 <= ar <= 2.5:
                found = True
                cv2.rectangle(crop, (rx, ry), (rx + rw, ry + rh), (0, 255, 0), 2)
                break
    return found, crop

# --- Flask API Routes ---
@app.route("/violations", methods=["GET"])
def get_violations():
    return jsonify(read_violations())

@app.route("/detect", methods=["POST"])
def detect_and_notify():
    payload = request.get_json()
    image_uri = payload.get("imageUri")
    
    if not image_uri:
        return jsonify({"error": "No imageUri provided"}), 400

    try:
        # Decode base64 image
        header, encoded = image_uri.split(",", 1)
        image_data = base64.b64decode(encoded)
        image = Image.open(io.BytesIO(image_data))
        frame = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
    except Exception as e:
        return jsonify({"error": f"Failed to decode image: {str(e)}"}), 400

    # Simple placeholder for person detection.
    # In a real app, you'd use a model (like YOLO) to get this bounding box.
    h, w, _ = frame.shape
    # Assuming the person is centered and takes up most of the frame.
    person_box = (w * 0.1, h * 0.1, w * 0.9, h * 0.9)

    id_found, _ = detect_id_in_chest(frame, person_box)
    
    assessment_result = ""
    email_sent = False

    if not id_found:
        assessment_result = "Violation detected: No ID card found in chest region."
        student_info = {} # Placeholder
        timestamp = datetime.now().isoformat()
        
        # Log violation
        violations = read_violations()
        new_violation = {
            "id": f"V{len(violations) + 1:03d}",
            "studentName": "Unknown",
            "violationType": "No ID Card",
            "timestamp": timestamp,
            "image": image_uri, # Storing data URI directly, might be large
            "status": "Alert Sent",
            "assessment": assessment_result,
        }
        violations.append(new_violation)
        write_violations(violations)
        
        # Send email
        email_sent = send_violation_email(student_info, timestamp, image_uri)
    else:
        assessment_result = "No violation detected: ID card-like object found."

    return jsonify({
        "emailSent": email_sent,
        "assessmentResult": assessment_result
    })

if __name__ == "__main__":
    # Allow CORS for all domains on all routes for local development
    from flask_cors import CORS
    CORS(app)
    app.run(port=5001, debug=True)

    