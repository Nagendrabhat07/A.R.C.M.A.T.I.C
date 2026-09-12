from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import pandas as pd
import numpy as np
from datetime import datetime, timezone

app = FastAPI()

# Load the compiled binaries
model = joblib.load("xgboost_appsec_multiclass.joblib")
encoder = joblib.load("label_encoder.joblib")
pca = joblib.load("spatial_pca.joblib")
print("✅ A.R.C.M.A.T.I.C. Advanced AppSec Models Loaded!")

features = [
    'packet_rate', 'cpu_load', 'sqli_flag', 'xss_flag', 
    'cmd_injection_flag', 'path_traversal_flag', 'sqlKeywordCount', 
    'xssPatternCount', 'commandInjectionPatternCount', 'pathTraversalPatternCount', 
    'specialCharacterCount', 'payloadLength', 'digitCount', 'whitespaceCount'
]

# Strict validation schema
class MLFeatures(BaseModel):
    packet_rate: float = 0.0
    cpu_load: float = 0.0
    sqli_flag: int = 0
    xss_flag: int = 0
    cmd_injection_flag: int = 0
    path_traversal_flag: int = 0
    sqlKeywordCount: float = 0.0
    xssPatternCount: float = 0.0
    commandInjectionPatternCount: float = 0.0
    pathTraversalPatternCount: float = 0.0
    specialCharacterCount: float = 0.0
    payloadLength: float = 0.0
    digitCount: float = 0.0
    whitespaceCount: float = 0.0

@app.get("/health")
async def check_health():
    return {"status": "online"}

@app.post("/predict")
async def predict_threat(data: MLFeatures):
    input_df = pd.DataFrame([data.model_dump()], columns=features)
    
    spatial_coords = pca.transform(input_df)[0]
    probabilities = model.predict_proba(input_df)[0]
    top_index = np.argmax(probabilities)
    confidence = float(probabilities[top_index])
    attack_type = encoder.inverse_transform([top_index])[0]
    
    severity = "LOW"
    if confidence >= 0.80:
        severity = "CRITICAL"
    elif confidence >= 0.50:
        severity = "HIGH"
        
    importances = model.feature_importances_
    weighted_impacts = importances * input_df.iloc[0].values
    top_driver_indices = np.argsort(weighted_impacts)[-2:][::-1]
    
    top_drivers = [
        {"feature": features[i], "impact": round(float(weighted_impacts[i]), 2)}
        for i in top_driver_indices if weighted_impacts[i] > 0
    ]

    return {
        "attack_detected": bool(attack_type != 'BENIGN'),
        "attack_type": attack_type,
        "confidence": round(confidence, 2),
        "severity": severity if attack_type != 'BENIGN' else "NONE",
        "visual_spatial_vector": {
            "x": round(float(spatial_coords[0]), 2),
            "y": round(float(spatial_coords[1]), 2),
            "z": round(float(spatial_coords[2]), 2)
        },
        "top_drivers": top_drivers,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }