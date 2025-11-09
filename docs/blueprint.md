# **App Name**: Campus Sentinel

## Core Features:

- ID Card Detection: Detect whether a student is wearing their ID card using YOLOv8 trained on local data (C:\Users\vinit\Desktop\collge_dicipline_ai\student-id-card-detection.v1i.yolov8.zip\train).
- Face Recognition: Recognize the student's face and match it against a database of registered students.
- Violation Alert: If a student is not wearing their ID or is not recognized, generate an alert with the student's detected image. An AI tool will be used to assess if the violation is worth sending.
- Email Notification: Send an email notification to vinithbhandary253@gmail.com if a violation is detected, including details of the violation, student image if available, and timestamp.
- Student Database: Maintain a database of registered students with their photos and ID card information.
- Admin Dashboard: Provide a dashboard for administrators to view violation history, manage student data, and configure system settings.
- Real-time Monitoring: Display the camera feed and detection results in real-time.

## Style Guidelines:

- Primary color: Deep Blue (#3F51B5) to convey security and trust.
- Background color: Light Gray (#F5F5F5) to provide a clean and professional look.
- Accent color: Orange (#FF9800) to highlight important alerts and actions.
- Body and headline font: 'Inter', a grotesque-style sans-serif, offering a modern, machined, objective, neutral aesthetic ideal for the application.
- Use consistent and clear icons to represent different actions and statuses within the application.
- Design a clean and intuitive layout for the admin dashboard, with clear navigation and easy-to-understand data visualizations.
- Implement subtle animations for UI feedback, such as loading indicators and confirmation messages.