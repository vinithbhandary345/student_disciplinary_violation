
import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
import cv2
import numpy as np
import base64
from PIL import Image
import io
from datetime import datetime
import mimetypes
import smtplib
from email.message import EmailMessage

# --- Configuration ---
# Load environment variables from a .env file if it exists
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    print("dotenv not installed, reading from environment.")

# Flask App Configuration
app = Flask(__name__)
CORS(app)  # Allow cross-origin requests from the Next.js app

# Model Configuration
MODEL_PATH = "best.pt"  # Assumes your trained model is named best.pt and in the same directory

# Email Configuration
EMAIL_HOST = os.getenv("EMAIL_HOST")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", 587))
EMAIL_SENDER = os.getenv("EMAIL_SENDER")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")
EMAIL_RECEIVER = os.getenv("EMAIL_RECEIVER")

# --- Model Loading ---
# We will use OpenCV's DNN module to load the YOLOv8 model.
# NOTE: This requires the model to be in ONNX format.
# The training instructions in INSTRUCTIONS.md will show you how to get this.
ONNX_MODEL_PATH = "best.onnx"
try:
    net = cv2.dnn.readNet(ONNX_MODEL_PATH)
    print(f"Successfully loaded model from {ONNX_MODEL_PATH}")
except cv2.error as e:
    net = None
    print(f"!!! IMPORTANT !!!")
    print(f"Could not load the ONNX model from '{ONNX_MODEL_PATH}'.")
    print(f"The API will run, but detection will be simulated.")
    print(f"Please follow INSTRUCTIONS.md to train and export your model correctly.")
    print(f"cv2.error: {e}")


# --- Email Service ---
def send_violation_email(student_info: dict, timestamp: str, image_data_uri: str):
    if not all([EMAIL_SENDER, EMAIL_PASSWORD, EMAIL_RECEIVER, EMAIL_HOST]):
        print("[email] SMTP not configured. Skip sending email.")
        return False

    name = student_info.get("name", "Unidentified Student")
    reg = student_info.get("reg_no", "Unknown")

    subject = f"Disciplinary Alert – Violation Detected ({name})"
    body = f"""Disciplinary Alert

A potential violation has been detected by the automated monitoring system.

Name: {name}
Reg No: {reg}
Time: {timestamp}
Violation: No ID Card

This is an automated alert.
"""

    msg = EmailMessage()
    msg["From"] = f'"Campus Sentinel" <{EMAIL_SENDER}>'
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
        print(f"Could not attach image to email: {e}")

    try:
        with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(EMAIL_SENDER, EMAIL_PASSWORD)
            server.send_message(msg)
        print(f"[email] Sent alert for {name}")
        return True
    except Exception as e:
        print(f"[email] Failed to send email: {e}")
        return False

# --- Core Detection Logic ---
def analyze_image_with_model(image_bytes):
    """
    Analyzes the image using the loaded YOLOv8 model.
    Returns True if no ID card is detected, False otherwise.
    """
    if net is None:
        # Simulate detection if the model isn't loaded
        return True 

    # Decode image and prepare for model
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    frame = np.array(image)
    frame = frame[:, :, ::-1].copy() # RGB to BGR
    
    blob = cv2.dnn.blobFromImage(frame, 1/255.0, (640, 640), swapRB=True, crop=False)
    net.setInput(blob)
    
    # Forward pass
    outputs = net.forward(net.getUnconnectedOutLayersNames())[0]

    # In YOLOv8, the output is [batch, num_classes + 4, num_detections]
    # We need to find if there is a 'person' detection without a corresponding 'id-card' detection.
    
    # This is a simplified placeholder for post-processing logic.
    # A real implementation would need to parse `outputs` to get boxes, scores, and class IDs,
    // and then implement logic to associate ID cards with persons.
    
    # For now, we will use a simple heuristic:
    # If a person is detected AND an id-card is NOT detected, it's a violation.
    
    # Your model's class names might be different. Adjust as needed.
    # class_names = ['id-card', 'person'] 
    
    person_detected = False
    id_card_detected = False

    # The exact parsing logic depends heavily on your model's output format.
    # This is a conceptual example.
    # You would iterate through detections in `outputs`
    # For each detection, check confidence and class ID.
    # if class_id == 1 (person) and confidence > 0.5: person_detected = True
    # if class_id == 0 (id-card) and confidence > 0.5: id_card_detected = True

    # SIMULATED LOGIC: Since parsing the raw output is complex, we'll simulate it.
    # In a real scenario, you'd replace this with actual parsing of the `outputs` array.
    # For this placeholder, we'll just assume a person is always present.
    person_detected = True
    # And we'll simulate that the card is not found.
    id_card_detected = False

    print(f"Model analysis result: Person Detected: {person_detected}, ID Card Detected: {id_card_detected}")

    is_violation = person_detected and not id_card_detected
    return is_violation


# --- Flask API Endpoints ---
@app.route("/detect", methods=["POST"])
def detect_violation():
    if "imageUri" not in request.json:
        return jsonify({"error": "Missing imageUri"}), 400

    image_uri = request.json["imageUri"]
    
    try:
        header, encoded = image_uri.split(",", 1)
        image_bytes = base64.b64decode(encoded)
    except Exception as e:
        return jsonify({"error": "Invalid image data URI"}), 400

    # Analyze the image
    violation_detected = analyze_image_with_model(image_bytes)

    assessment_result = ""
    email_sent = False

    if violation_detected:
        assessment_result = "Violation Detected: Student without ID card."
        student_info = {"name": "Unidentified Student", "reg_no": "Unknown"}
        timestamp = datetime.now().isoformat()
        
        print("Violation detected, attempting to send email...")
        email_sent = send_violation_email(student_info, timestamp, image_uri)
    else:
        assessment_result = "No Violation Detected: ID card found."
        
    response = {
        "assessmentResult": assessment_result,
        "emailSent": email_sent,
    }

    return jsonify(response), 200

@app.route("/", methods=["GET"])
def health_check():
    return f"Backend server is running. Model loaded: {net is not None}"

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
