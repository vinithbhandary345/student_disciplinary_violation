
# Project Setup and Training Instructions

This document provides the steps to set up your local environment, train your custom YOLOv8 model, and run the complete application.

## Part 1: Setting up the Python Backend

Your project now uses a Python backend to run the AI model. You'll need to install the required Python packages.

1.  **Open a terminal** in your VS Code project folder.

2.  **Create a virtual environment** (recommended). This keeps your project's dependencies isolated.
    ```bash
    python -m venv venv
    ```

3.  **Activate the virtual environment**:
    *   On **Windows**: `.\venv\Scripts\activate`
    *   On **macOS/Linux**: `source venv/bin/activate`

4.  **Install Python dependencies**:
    ```bash
    pip install flask python-dotenv opencv-python Pillow flask-cors ultralytics
    ```
    *   `flask`, `flask-cors`: For the web server.
    *   `opencv-python`, `Pillow`: For image processing.
    *   `python-dotenv`: To load your email credentials.
    *   `ultralytics`: This is the library for YOLOv8, which you'll use for training.

## Part 2: Training Your YOLOv8 Model

These steps assume you have your dataset from Roboflow as a `.zip` file.

1.  **Unzip Your Dataset**: Unzip the `student-id-card-detection.v1i.yolov8.zip` file into your project folder. You should now have a folder structure like:
    ```
    /train
        /images
        /labels
    /valid
        /images
        /labels
    /test
        /images
        /labels
    data.yaml
    ```

2.  **Create a Training Script**: Create a new file in your project named `train.py` and add the following code:

    ```python
    from ultralytics import YOLO

    def main():
        # Load a pre-trained YOLOv8 model to start from. 'yolov8n.pt' is small and fast.
        model = YOLO('yolov8n.pt')

        # Train the model using your dataset
        # The `data.yaml` file tells YOLO where to find your images and labels.
        print("Starting model training...")
        results = model.train(data='data.yaml', epochs=50, imgsz=640)
        print("Training complete!")

        # Export the model to ONNX format.
        # This is a standard format that makes it easier to use in different environments.
        print("Exporting model to ONNX format...")
        model.export(format='onnx')
        print("Export complete! Your model is saved as 'best.onnx'.")

    if __name__ == '__main__':
        main()
    ```

3.  **Run the Training**: In your terminal (with the virtual environment still active), run the script:
    ```bash
    python train.py
    ```
    This process will take time, depending on your computer's hardware (a GPU will speed it up significantly). When it's finished, you will have two important files:
    *   `runs/detect/train/weights/best.pt`: Your trained model weights.
    *   `runs/detect/train/weights/best.onnx`: The model converted to ONNX format.

4.  **Move the Model**: Copy the `best.onnx` file from the `runs/detect/train/weights/` directory into the **root** of your project folder, so it sits next to `backend.py`. The backend is configured to load `best.onnx`.

## Part 3: Running the Full Application

You need to run two processes simultaneously in two separate terminals.

### Terminal 1: Run the Python Backend

1.  **Set up credentials**: Create a file named `.env` in the root of your project. Add your email credentials. For Gmail, you will need to generate an "App Password".

    ```env
    EMAIL_HOST=smtp.gmail.com
    EMAIL_PORT=587
    EMAIL_SENDER=your_email@gmail.com
    EMAIL_PASSWORD=your_google_app_password
    EMAIL_RECEIVER=email_to_receive_alerts@example.com
    ```

2.  **Start the server**: In your first terminal (with the virtual environment active), run:
    ```bash
    python backend.py
    ```
    You should see output indicating the Flask server is running and whether the model loaded successfully.

### Terminal 2: Run the Next.js Frontend

1.  **Open a second terminal** in VS Code.
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Start the app**:
    ```bash
    npm run dev
    ```

You can now open your browser to `http://localhost:9002` to see the application. The frontend will communicate with your Python backend for violation detection.
