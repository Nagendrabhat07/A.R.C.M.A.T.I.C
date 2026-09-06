from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import pandas as pd # Needed to format the data for XGBoost

app = FastAPI()

# 1. LOAD THE REAL MODEL INTO RAM
model = joblib.load("xgboost_threat_model.joblib")
print("SUCCESS: Real XGBoost Model loaded and ready!")

class MLFeatures(BaseModel):
    packet_rate: float
    cpu_load: float

# --- HEALTH CHECK ROUTE ---
@app.get("/health")
async def check_health():
    return {"status": "online", "service": "A.R.C.M.A.T.I.C ML Brain"}

@app.post("/predict")
async def predict_threat(data: MLFeatures):
    print(f"Received features from Node: Packet Rate={data.packet_rate}, CPU={data.cpu_load}", flush=True)
    # 2. FORMAT DATA EXACTLY HOW THE MODEL WAS TRAINED
    # We used Pandas DataFrame with specific column names during training,
    # so we must give it exactly that same format during prediction.
    features_df = pd.DataFrame([{
        'packet_rate': data.packet_rate, 
        'cpu_load': data.cpu_load
    }])
    
    # 3. MAKE THE PREDICTION
    # .predict() outputs an array like [1] or [0]
    prediction = model.predict(features_df)
    
    # Convert numpy output to standard Python boolean
    is_threat_detected = bool(prediction[0] == 1)
    
    return {
        "threat": is_threat_detected
    }