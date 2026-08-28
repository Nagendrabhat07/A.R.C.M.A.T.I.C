import pandas as pd
import xgboost as xgb
import joblib

print("1. Loading historical cybersecurity data...")
# In the real world, this would be a massive CSV file.
# For this guide, we are creating a mini-dataset in code.
# Normal traffic = low packets/CPU. DDoS attacks = high packets/CPU.
data = {
    'packet_rate': [100, 150, 200, 800, 1200, 1500, 2000, 90],
    'cpu_load':    [20.0, 25.0, 30.0, 80.0, 95.0, 98.0, 99.0, 15.0],
    'is_threat':   [0,    0,    0,    1,    1,    1,    1,    0] # Added an 80.0 threat!
}

df = pd.DataFrame(data)
X = df[['packet_rate', 'cpu_load']] # The features (inputs)
y = df['is_threat']                 # The labels (answers)

print("2. Training the XGBoost AI...")
# We tell XGBoost to look at the features and figure out how they relate to the labels
model = xgb.XGBClassifier(n_estimators=10, random_state=42)
model.fit(X, y)

print("3. Saving the model to your hard drive...")
# This saves the trained "brain" to a file in your current folder
joblib.dump(model, "xgboost_threat_model.joblib")

print("✅ Success! 'xgboost_threat_model.joblib' has been created.")