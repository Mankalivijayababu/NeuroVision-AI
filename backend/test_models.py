
from pathlib import Path
import json
import torch
import torch.nn as nn
from torchvision.models import vit_b_16

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "models"

DEVICE = torch.device("cpu")

def load_model(filename, num_classes):
    path = MODEL_DIR / filename

    print(f"\nLoading: {filename}")

    checkpoint = torch.load(
        path,
        map_location="cpu",
        weights_only=True
    )

    model = vit_b_16(weights=None)
    model.heads.head = nn.Linear(768, num_classes)

    model.load_state_dict(checkpoint["model_state_dict"])
    model.to(DEVICE)
    model.eval()

    print("Architecture: ViT-B/16")
    print("Classes:", checkpoint["class_names"])
    print("Parameters:", sum(p.numel() for p in model.parameters()))
    print("Status: SUCCESS")

    return model


if __name__ == "__main__":
    alz_model = load_model(
        "alzheimer_vit_b16.pth", 3
    )

    brain_model = load_model(
        "brain_tumor_vit_b16.pth", 4
    )

    print("\nALL MODELS LOADED SUCCESSFULLY")
