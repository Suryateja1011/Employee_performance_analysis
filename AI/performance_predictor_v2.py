import pandas as pd
import numpy as np
import mysql.connector
import joblib
import matplotlib.pyplot as plt

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# ===================================
# 1. CONFIGURATION
# ===================================

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "root123",   # change if needed
    "database": "employee_performance_db"
}

SYNTHETIC_DATA_PATH = "synthetic_edge_employee_performance.csv"
MODEL_PATH = "performance_model_v2.pkl"

FEATURES = [
    "productivity_score",
    "teamwork_score",
    "initiative_score",
    "attendance_rate",
    "skill_growth_score",
    "avg_project_score",
    "trainings_completed"
]

TARGET = "actual_rating"

# ===================================
# 2. LOAD REAL DATA FROM DATABASE
# ===================================

print("Connecting to database...")

conn = mysql.connector.connect(**DB_CONFIG)

query = """
SELECT 
    k.productivity_score,
    k.teamwork_score,
    k.initiative_score,
    k.attendance_rate,
    k.skill_growth_score,

    COALESCE(AVG(ep.contribution_score), 0) AS avg_project_score,
    COALESCE(COUNT(t.training_id), 0) AS trainings_completed,

    a.actual_rating
FROM KPI_Record k
JOIN Appraisal a 
    ON k.emp_id = a.emp_id 
    AND k.review_period = a.review_period
LEFT JOIN Employee_Project ep 
    ON k.emp_id = ep.emp_id
LEFT JOIN Training_Record t
    ON k.emp_id = t.emp_id
GROUP BY 
    k.kpi_id,
    a.actual_rating;

"""

df_real = pd.read_sql(query, conn)
conn.close()

print(f"Real data loaded: {df_real.shape}")

# ===================================
# 3. LOAD SYNTHETIC EDGE-CASE DATA
# ===================================

df_synth = pd.read_csv(SYNTHETIC_DATA_PATH)
print(f"Synthetic data loaded: {df_synth.shape}")

# ===================================
# 4. COMBINE DATASETS (MODEL v2)
# ===================================

df_combined = pd.concat([
    df_real[FEATURES + [TARGET]],
    df_synth[FEATURES + [TARGET]]
], ignore_index=True)

print(f"Combined dataset shape: {df_combined.shape}")

X = df_combined[FEATURES]
y = df_combined[TARGET]

# ===================================
# 5. TRAIN–TEST SPLIT
# ===================================

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.2,
    random_state=42
)

# ===================================
# 6. TRAIN RANDOM FOREST (v2)
# ===================================

print("Training Random Forest v2...")

model_v2 = RandomForestRegressor(
    n_estimators=300,
    max_depth=10,
    min_samples_split=5,
    min_samples_leaf=3,
    random_state=42,
    n_jobs=-1
)

model_v2.fit(X_train, y_train)

# ===================================
# 7. EVALUATION
# ===================================

preds = model_v2.predict(X_test)

mae = mean_absolute_error(y_test, preds)
rmse = np.sqrt(mean_squared_error(y_test, preds))
r2 = r2_score(y_test, preds)

print("\n====== MODEL v2 PERFORMANCE ======")
print(f"MAE  : {mae:.4f}")
print(f"RMSE : {rmse:.4f}")
print(f"R²   : {r2:.4f}")
print("=================================\n")

# ===================================
# 8. FEATURE IMPORTANCE PLOT
# ===================================

importances = model_v2.feature_importances_
indices = np.argsort(importances)

plt.figure(figsize=(8, 6))
plt.barh(
    range(len(indices)),
    importances[indices]
)
plt.yticks(range(len(indices)), [FEATURES[i] for i in indices])
plt.xlabel("Importance")
plt.title("Feature Importance – Random Forest v2")
plt.tight_layout()
plt.show()

# ===================================
# 9. EDGE-CASE SANITY CHECK
# ===================================

edge_case = pd.DataFrame([{
    "productivity_score": 30,
    "teamwork_score": 30,
    "initiative_score": 30,
    "attendance_rate": 60,
    "skill_growth_score": 30,
    "avg_project_score": 0,
    "trainings_completed": 0
}])

edge_prediction = model_v2.predict(edge_case)[0]
print("Edge-case prediction (low performance):", round(edge_prediction, 3))

# ===================================
# 10. SAVE MODEL
# ===================================

joblib.dump(model_v2, MODEL_PATH)
print(f"\nModel v2 saved as {MODEL_PATH}")
