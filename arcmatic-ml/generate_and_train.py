import pandas as pd
import numpy as np
import xgboost as xgb
import joblib
from sklearn.preprocessing import LabelEncoder
from sklearn.decomposition import PCA

# 1. THE 14-DIMENSIONAL FEATURE VECTOR
features = [
    'packet_rate', 'cpu_load', 'sqli_flag', 'xss_flag', 
    'cmd_injection_flag', 'path_traversal_flag', 'sqlKeywordCount', 
    'xssPatternCount', 'commandInjectionPatternCount', 'pathTraversalPatternCount', 
    'specialCharacterCount', 'payloadLength', 'digitCount', 'whitespaceCount'
]

print("1. Generating highly realistic synthetic AppSec dataset...")

def generate_samples(n_samples, base_profiles):
    rows = []
    labels = []
    
    for label, profile in base_profiles.items():
        for _ in range(n_samples):
            # Use normal distribution around the base values, clipping below 0
            sample = [
                np.clip(np.random.normal(profile[i][0], profile[i][1]), 0, None) 
                if isinstance(profile[i], tuple) else profile[i]
                for i in range(len(features))
            ]
            
            # Ensure flags stay as strict integers (0 or 1)
            for flag_idx in [2, 3, 4, 5]:
                sample[flag_idx] = int(sample[flag_idx])
            
            # Ensure counts and lengths are integers
            for count_idx in range(6, 14):
                sample[count_idx] = int(round(sample[count_idx]))
                
            rows.append(sample)
            labels.append(label)
            
    return pd.DataFrame(rows, columns=features), labels

# Define the mathematical bounds for each attack type (mean, standard deviation)
# The SDK outputs fractional packet rates (e.g. 0.0005), so we match that reality.
profiles = {
    # FORMAT: (mean, std_dev) or exact_value for flags
    'BENIGN': [
        (0.0006, 0.0002), (12.0, 5.0),  # packet_rate, cpu_load
        0, 0, 0, 0,                     # Flags
        (0.1, 0.3), (0.0, 0.1), (0.0, 0.1), (0.0, 0.1), # AppSec Keyword/Pattern Counts
        (2.0, 2.0), (150, 50), (5.0, 3.0), (10.0, 5.0)  # Struct Counts (SpecChars, Len, Digits, Spaces)
    ],
    'DDOS': [
        (0.0500, 0.0100), (92.0, 6.0),  # Massive spike in network and CPU
        0, 0, 0, 0, 
        (0.0, 0.1), (0.0, 0.1), (0.0, 0.1), (0.0, 0.1), 
        (1.0, 1.0), (50, 20), (0.0, 1.0), (2.0, 2.0)
    ],
    'SQL_INJECTION': [
        (0.0007, 0.0002), (25.0, 8.0),  # Normal traffic, slightly elevated CPU from DB queries
        1, 0, 0, 0,                     # SQLi flag tripped
        (3.5, 1.5), (0.0, 0.1), (0.0, 0.1), (0.0, 0.1), # High SQL keywords (SELECT, UNION, --)
        (14.0, 4.0), (120, 30), (15.0, 5.0), (20.0, 6.0) # High special chars & digits
    ],
    'XSS': [
        (0.0006, 0.0002), (15.0, 5.0), 
        0, 1, 0, 0,                     # XSS flag tripped
        (0.0, 0.1), (4.0, 1.5), (0.0, 0.1), (0.0, 0.1), # High XSS patterns (<script>, javascript:)
        (22.0, 5.0), (350, 80), (4.0, 2.0), (5.0, 2.0)  # Very long payloads, lots of special chars
    ],
    'COMMAND_INJECTION': [
        (0.0008, 0.0003), (35.0, 10.0), # Higher CPU from shelling out
        0, 0, 1, 0, 
        (0.0, 0.1), (0.0, 0.1), (2.5, 1.0), (0.0, 0.1), # High CMD patterns (|, ;, &&)
        (9.0, 3.0), (90, 25), (6.0, 3.0), (8.0, 3.0)
    ],
    'PATH_TRAVERSAL': [
        (0.0005, 0.0002), (18.0, 6.0), 
        0, 0, 0, 1, 
        (0.0, 0.1), (0.0, 0.1), (0.0, 0.1), (5.0, 1.5), # High traversal patterns (../, %2e%2e%2f)
        (16.0, 4.0), (80, 20), (2.0, 2.0), (0.0, 0.5)   # Lots of slashes/dots, zero spaces
    ]
}

# Generate 1000 samples per class (6000 rows total)
df, raw_labels = generate_samples(1000, profiles)

print("2. Exporting dataset to CSV for hackathon judging...")
df['label'] = raw_labels
df.to_csv("arcmatic_synthetic_training_data.csv", index=False)
print("   -> Saved 'arcmatic_synthetic_training_data.csv'")

# Drop the label column from the feature matrix
X = df.drop('label', axis=1)

print("3. Encoding labels and training 3D PCA projection...")
encoder = LabelEncoder()
y_encoded = encoder.fit_transform(raw_labels)

pca = PCA(n_components=3)
pca.fit(X)

print("4. Compiling the XGBoost Multi-Class Engine...")
model = xgb.XGBClassifier(
    objective='multi:softprob', 
    num_class=len(encoder.classes_),
    n_estimators=150,      # More trees for a larger dataset
    max_depth=6,           # Deeper trees to catch complex AppSec patterns
    learning_rate=0.1, 
    random_state=42,
    n_jobs=-1              # Use all CPU cores
)
model.fit(X, y_encoded)

print("5. Exporting production models to disk...")
joblib.dump(model, "xgboost_appsec_multiclass.joblib")
joblib.dump(encoder, "label_encoder.joblib")
joblib.dump(pca, "spatial_pca.joblib")
print("✅ A.R.C.M.A.T.I.C. AI is fully trained and ready!")