import pandas as pd
import numpy as np
import xgboost as xgb
import joblib
from sklearn.preprocessing import LabelEncoder
from sklearn.decomposition import PCA
import json
from datetime import datetime, timezone

# 1. DEFINE THE 14-DIMENSIONAL FEATURE VECTOR
features = [
    'packet_rate', 'cpu_load', 'sqli_flag', 'xss_flag', 
    'cmd_injection_flag', 'path_traversal_flag', 'sqlKeywordCount', 
    'xssPatternCount', 'commandInjectionPatternCount', 'pathTraversalPatternCount', 
    'specialCharacterCount', 'payloadLength', 'digitCount', 'whitespaceCount'
]

print("1. Generating multi-class training dataset...")
# Creating synthetic training data for the 6 categories
data = {
    'BENIGN':             [50,  20.0, 0, 0, 0, 0, 0, 0, 0, 0, 2,  150, 5,  10],
    'DDOS':               [800, 95.0, 0, 0, 0, 0, 0, 0, 0, 0, 1,  50,  0,  2],
    'SQL_INJECTION':      [60,  25.0, 1, 0, 0, 0, 4, 0, 0, 0, 12, 120, 15, 20],
    'XSS':                [45,  22.0, 0, 1, 0, 0, 0, 3, 0, 0, 18, 250, 4,  5],
    'COMMAND_INJECTION':  [55,  30.0, 0, 0, 1, 0, 0, 0, 2, 0, 8,  90,  6,  8],
    'PATH_TRAVERSAL':     [40,  21.0, 0, 0, 0, 1, 0, 0, 0, 4, 15, 80,  2,  0]
}

# Expand dataset to 600 rows (100 per class) with slight random noise
rows = []
labels = []
for label, base_vector in data.items():
    for _ in range(100):
        # Add slight mathematical noise to prevent overfitting
        noise_vector = [max(0, val + np.random.normal(0, val*0.1 if val > 0 else 0.1)) for val in base_vector]
        rows.append(noise_vector)
        labels.append(label)

df = pd.DataFrame(rows, columns=features)

# Encode text labels (BENIGN, DDOS, etc.) into integers (0, 1, 2...) for XGBoost
encoder = LabelEncoder()
y_encoded = encoder.fit_transform(labels)

print("2. Training 3D Spatial Vector Projection (PCA)...")
# PCA reduces the 14 features down to 3 coordinates (x, y, z) for the AR holographic view
pca = PCA(n_components=3)
pca.fit(df)

print("3. Training XGBoost Multi-Class Engine...")
# objective='multi:softprob' ensures we get confidence percentages out of 1.00
model = xgb.XGBClassifier(
    objective='multi:softprob', 
    num_class=len(encoder.classes_),
    n_estimators=100, 
    max_depth=5, 
    learning_rate=0.1, 
    random_state=42
)
model.fit(df, y_encoded)

print("4. Exporting models to disk...")
joblib.dump(model, "xgboost_appsec_multiclass.joblib")
joblib.dump(encoder, "label_encoder.joblib")
joblib.dump(pca, "spatial_pca.joblib")
print("✅ Core models successfully compiled!\n")


# ==========================================
# INFERENCE DEMONSTRATION (For ml_service.py)
# ==========================================

def simulate_fastapi_prediction(telemetry_dict):
    """This replicates what your FastAPI /predict route will do"""
    
    # Convert incoming JSON telemetry into a DataFrame
    input_df = pd.DataFrame([telemetry_dict], columns=features)
    
    # 1. Get AR Spatial Coordinates (x, y, z)
    spatial_coords = pca.transform(input_df)[0]
    
    # 2. Get Threat Probabilities
    probabilities = model.predict_proba(input_df)[0]
    
    # 3. Identify highest confidence prediction
    top_index = np.argmax(probabilities)
    confidence = float(probabilities[top_index])
    attack_type = encoder.inverse_transform([top_index])[0]
    
    # 4. Calculate Severity
    severity = "LOW"
    if confidence >= 0.80:
        severity = "CRITICAL"
    elif confidence >= 0.50:
        severity = "HIGH"
        
    # 5. Extract Explainable AI Drivers (Lightweight Feature Importance)
    # Maps global feature importance against the input to see what triggered it
    importances = model.feature_importances_
    weighted_impacts = importances * input_df.iloc[0].values
    
    # Sort and get top 2 drivers
    top_driver_indices = np.argsort(weighted_impacts)[-2:][::-1]
    top_drivers = [
        {"feature": features[i], "impact": round(float(weighted_impacts[i]), 2)}
        for i in top_driver_indices if weighted_impacts[i] > 0
    ]

    # Build the final AR-ready JSON payload
    response = {
        "app_id": "production-server-01",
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
    
    return response

# --- RUN A SIMULATED SQL INJECTION ATTACK ---
print("--- INITIATING LIVE INFERENCE TEST ---")
sample_sqli_telemetry = {
    'packet_rate': 65.0, 'cpu_load': 24.5, 'sqli_flag': 1, 'xss_flag': 0, 
    'cmd_injection_flag': 0, 'path_traversal_flag': 0, 'sqlKeywordCount': 5, 
    'xssPatternCount': 0, 'commandInjectionPatternCount': 0, 'pathTraversalPatternCount': 0, 
    'specialCharacterCount': 14, 'payloadLength': 140, 'digitCount': 10, 'whitespaceCount': 22
}

output_json = simulate_fastapi_prediction(sample_sqli_telemetry)
print(json.dumps(output_json, indent=2))