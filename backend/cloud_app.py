
import base64
import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from gradio_client import Client, handle_file

from backend.auth import router as auth_router, get_current_user
from backend.limiter import limiter

app = FastAPI(
    title="NeuroVision AI Cloud API",
    description="NeuroVision AI authentication and inference bridge",
    version="1.1.0"
)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://neurovision-ai-frontend.vercel.app"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)

HF_SPACE = "mvb999/neurovision-ai"


def extract_label(text):
    if not text:
        return "Unknown"

    text = str(text).strip()

    for line in text.splitlines():
        line = line.strip()

        if line.startswith("**") and line.endswith("**"):
            return line.strip("*").strip()

    return text[:120]


def normalize_probabilities(raw):
    probabilities = {}

    if isinstance(raw, dict):
        if "confidences" in raw:
            raw = raw["confidences"]

        elif "scores" in raw:
            raw = raw["scores"]

        elif "label" in raw:
            return {
                str(raw["label"]): float(raw.get("confidence", 1.0))
            }

    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, dict):
                label = item.get("label")
                score = item.get("confidence", item.get("score"))

                if label is not None and score is not None:
                    probabilities[str(label)] = float(score)

            elif isinstance(item, (list, tuple)) and len(item) >= 2:
                probabilities[str(item[0])] = float(item[1])

    elif isinstance(raw, dict):
        for label, value in raw.items():
            if isinstance(value, (int, float)):
                probabilities[str(label)] = float(value)

    return probabilities


def read_image_output(output):
    if output is None:
        return None

    if isinstance(output, dict):
        output = output.get("path") or output.get("filepath")

    if not output:
        return None

    path = Path(str(output))

    if path.is_file():
        return base64.b64encode(
            path.read_bytes()
        ).decode("utf-8")

    return None


def run_hf_prediction(image_path, disease_type):
    client = Client(HF_SPACE, hf_token=os.getenv("HF_TOKEN"))

    result = client.predict(
        image=handle_file(image_path),
        disease_type=disease_type,
        api_name="/predict"
    )

    if not isinstance(result, (list, tuple)) or len(result) < 3:
        raise RuntimeError("Unexpected response from model service.")

    prediction_text = result[0]
    raw_probabilities = result[1]
    heatmap_output = result[2]

    probabilities = normalize_probabilities(raw_probabilities)

    predicted_class = None

    if isinstance(raw_probabilities, dict):
        predicted_class = raw_probabilities.get("label")

    if not predicted_class and probabilities:
        predicted_class = max(
            probabilities,
            key=probabilities.get
        )

    if not predicted_class:
        predicted_class = extract_label(prediction_text)

    if not probabilities:
        probabilities = {predicted_class: 1.0}

    sorted_predictions = sorted(
        probabilities.items(),
        key=lambda item: item[1],
        reverse=True
    )

    predicted_class = sorted_predictions[0][0]
    confidence = sorted_predictions[0][1]

    second_prediction = (
        sorted_predictions[1][0]
        if len(sorted_predictions) > 1
        else "N/A"
    )

    second_confidence = (
        sorted_predictions[1][1]
        if len(sorted_predictions) > 1
        else 0.0
    )

    heatmap_base64 = read_image_output(heatmap_output)

    return {
        "predicted_class": predicted_class,
        "confidence": confidence,
        "second_prediction": second_prediction,
        "top_two_margin": confidence - second_confidence,
        "probabilities": probabilities,
        "heatmap_base64": heatmap_base64
    }


def process_upload(file, disease_type):
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")

    suffix = Path(file.filename).suffix or ".png"

    try:
        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False
        ) as temporary_file:

            temporary_file.write(file.file.read())
            temporary_path = temporary_file.name

        try:
            result = run_hf_prediction(
                temporary_path,
                disease_type
            )

            return result

        finally:
            try:
                os.remove(temporary_path)
            except OSError:
                pass

    except HTTPException:
        raise

    except Exception as exc:
        print("Inference bridge error:", repr(exc))

        raise HTTPException(
            status_code=502,
            detail="The model service is temporarily unavailable. Please try again."
        )


@app.get("/")
def home():
    return {"message": "NeuroVision AI Cloud API"}


@app.get("/health")
def health():
    return {"status": "healthy", "service": "cloud-api"}


@app.post("/predict/brain-tumor")
def predict_brain_tumor(
    file: UploadFile = File(...),
    user=Depends(get_current_user)
):
    return process_upload(
        file,
        "Brain Tumor"
    )


@app.post("/predict/alzheimer")
def predict_alzheimer(
    file: UploadFile = File(...),
    user=Depends(get_current_user)
):
    return process_upload(
        file,
        "Alzheimer's Disease"
    )
