
import io
import base64
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from backend.limiter import limiter

from PIL import Image, ImageOps, UnidentifiedImageError
from torchvision import transforms
from torchvision.models import vit_b_16

from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.auth import router as auth_router
from backend.auth import get_current_user


# =========================================================
# CONFIGURATION
# =========================================================

ROOT_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT_DIR / "models"

DEVICE = torch.device("cpu")

IMAGE_SIZE = 224
MAX_FILE_SIZE = 15 * 1024 * 1024

ALZ_CLASSES = ["AD", "CN", "MCI"]

BRAIN_CLASSES = [
    "glioma",
    "meningioma",
    "notumor",
    "pituitary"
]

torch.set_num_threads(4)


# =========================================================
# IMAGE PREPROCESSING
# =========================================================

transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])


# =========================================================
# FASTAPI APPLICATION
# =========================================================


app = FastAPI(
    title="NeuroVision AI",
    description="Multi-Disease Brain MRI Classification and Explainability",
    version="1.0.0"
)

app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

app.include_router(auth_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# =========================================================
# MODEL LOADER
# =========================================================

def load_model(filename, number_of_classes):

    model_path = MODEL_DIR / filename

    if not model_path.exists():
        raise FileNotFoundError(
            f"Model checkpoint not found: {model_path}"
        )

    checkpoint = torch.load(
        model_path,
        map_location="cpu",
        weights_only=True
    )

    model = vit_b_16(weights=None)

    model.heads.head = nn.Linear(
        768,
        number_of_classes
    )

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

    model.to(DEVICE)
    model.eval()

    print(f"Loaded model: {filename}")

    return model


# Load both trained models

alz_model = load_model(
    "alzheimer_vit_b16.pth",
    3
)

brain_model = load_model(
    "brain_tumor_vit_b16.pth",
    4
)


# =========================================================
# IMAGE VALIDATION
# =========================================================

async def read_upload_limited(file: UploadFile):
    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if len(file_bytes) > MAX_FILE_SIZE:
        raise ValueError("Maximum upload size is 15 MB.")

    if not file_bytes:
        raise ValueError("Uploaded file is empty.")

    return file_bytes


def validate_image(file_bytes):

    if not file_bytes:
        raise ValueError("Uploaded file is empty.")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise ValueError("Maximum upload size is 15 MB.")

    try:

        image = Image.open(io.BytesIO(file_bytes))
        image.verify()

        image = Image.open(io.BytesIO(file_bytes))
        image = ImageOps.exif_transpose(image).convert("RGB")

    except (UnidentifiedImageError, OSError):
        raise ValueError(
            "Invalid image. Upload a valid JPG, JPEG or PNG file."
        )

    if image.width < 32 or image.height < 32:
        raise ValueError("Image dimensions are too small.")

    if image.width > 10000 or image.height > 10000:
        raise ValueError("Image dimensions exceed the allowed limit.")

    return image


# =========================================================
# MODEL INPUT
# =========================================================

def prepare_image(image):

    tensor = transform(image)

    return tensor.unsqueeze(0).to(DEVICE)


# =========================================================
# GRADIENT-BASED VIT EXPLAINABILITY
# =========================================================

def generate_gradcam_style(model, tensor, class_index):

    captured = {
        "activations": None,
        "gradients": None
    }

    def capture_block_input(module, inputs):

        tokens = inputs[0]

        captured["activations"] = tokens

        tokens.register_hook(
            lambda gradient: captured.__setitem__(
                "gradients",
                gradient
            )
        )

    target_layer = model.encoder.layers[-1]

    hook = target_layer.register_forward_pre_hook(
        capture_block_input
    )

    model.zero_grad(set_to_none=True)

    try:

        with torch.enable_grad():

            logits = model(tensor)

            logits[0, class_index].backward()

        activations = captured["activations"].detach()
        gradients = captured["gradients"].detach()

    finally:

        hook.remove()
        model.zero_grad(set_to_none=True)

    # Remove CLS token

    activations = activations[:, 1:, :]
    gradients = gradients[:, 1:, :]

    # Gradient-weighted patch attribution

    weights = gradients.mean(
        dim=1,
        keepdim=True
    )

    cam = torch.relu(
        (weights * activations).sum(dim=-1)
    )

    cam = cam.reshape(1, 1, 14, 14)

    cam = F.interpolate(
        cam,
        size=(IMAGE_SIZE, IMAGE_SIZE),
        mode="bilinear",
        align_corners=False
    )[0, 0]

    cam = cam.cpu().numpy()

    cam = (
        cam - cam.min()
    ) / (
        cam.max() - cam.min() + 1e-8
    )

    return cam


# =========================================================
# HEATMAP OVERLAY
# =========================================================

def create_heatmap_overlay(image, heatmap):

    import matplotlib
    matplotlib.use("Agg")

    import matplotlib.pyplot as plt

    image = image.resize(
        (IMAGE_SIZE, IMAGE_SIZE)
    )

    fig, ax = plt.subplots(
        figsize=(5, 5)
    )

    ax.imshow(image)

    ax.imshow(
        heatmap,
        cmap="jet",
        alpha=0.45,
        vmin=0,
        vmax=1
    )

    ax.axis("off")

    buffer = io.BytesIO()

    fig.savefig(
        buffer,
        format="png",
        bbox_inches="tight",
        pad_inches=0
    )

    plt.close(fig)

    buffer.seek(0)

    return base64.b64encode(
        buffer.read()
    ).decode("utf-8")


# =========================================================
# PREDICTION ENGINE
# =========================================================

def run_prediction(model, image, classes):

    tensor = prepare_image(image)

    with torch.inference_mode():

        logits = model(tensor)

        probabilities = torch.softmax(
            logits,
            dim=1
        )[0]

    predicted_index = int(
        torch.argmax(probabilities).item()
    )

    ranked = torch.argsort(
        probabilities,
        descending=True
    )

    top_index = int(ranked[0].item())
    second_index = int(ranked[1].item())

    confidence = float(
        probabilities[top_index].item() * 100
    )

    second_confidence = float(
        probabilities[second_index].item() * 100
    )

    heatmap = generate_gradcam_style(
        model,
        tensor,
        predicted_index
    )

    overlay = create_heatmap_overlay(
        image,
        heatmap
    )

    probability_dict = {
        classes[i]: round(
            float(probabilities[i].item() * 100),
            2
        )
        for i in range(len(classes))
    }

    return {
        "predicted_class": classes[predicted_index],

        "confidence": round(confidence, 2),

        "second_prediction": classes[second_index],

        "second_confidence": round(
            second_confidence,
            2
        ),

        "top_two_margin": round(
            confidence - second_confidence,
            2
        ),

        "probabilities": probability_dict,

        "heatmap_base64": overlay,

        "explanation_method": (
            "Gradient-based ViT patch attribution"
        ),

        "explanation_note": (
            "The visualization shows image patches influencing "
            "the predicted class score. It is not validated "
            "disease localization or segmentation."
        ),

        "medical_disclaimer": (
            "Research prototype only. This output is not a "
            "medical diagnosis. Consult a qualified radiologist "
            "or healthcare professional."
        )
    }


# =========================================================
# API ROUTES
# =========================================================

@app.get("/")
def home():

    return {
        "application": "NeuroVision AI",
        "status": "running",
        "device": str(DEVICE),
        "models": [
            "Alzheimer's Disease",
            "Brain Tumour"
        ]
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "device": str(DEVICE),
        "alzheimer_loaded": alz_model is not None,
        "brain_tumor_loaded": brain_model is not None
    }


# =========================================================
# ALZHEIMER PREDICTION - JWT PROTECTED
# =========================================================

@app.post("/predict/alzheimer")
@limiter.limit("5/minute")
async def predict_alzheimer(
    request: Request,
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):

    try:

        image_bytes = await read_upload_limited(file)
        image = validate_image(image_bytes)

        return run_prediction(
            alz_model,
            image,
            ALZ_CLASSES
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# =========================================================
# BRAIN TUMOR PREDICTION - JWT PROTECTED
# =========================================================

@app.post("/predict/brain-tumor")
@limiter.limit("5/minute")
async def predict_brain_tumor(
    request: Request,
    file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):

    try:

        image_bytes = await read_upload_limited(file)
        image = validate_image(image_bytes)

        return run_prediction(
            brain_model,
            image,
            BRAIN_CLASSES
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
