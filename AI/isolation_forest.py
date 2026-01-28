import pandas as pd
from sqlalchemy import create_engine
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
# -----------------------------
# 1. Load data from MySQL
# -----------------------------
engine = create_engine(
    "mysql+pymysql://root:root123@localhost/employee_performance_db"
)
query = """
SELECT 
    k.emp_id,
    k.review_period,

    AVG(k.productivity_score) AS productivity_score,
    AVG(k.teamwork_score) AS teamwork_score,
    AVG(k.initiative_score) AS initiative_score,
    AVG(k.attendance_rate) AS attendance_rate,
    AVG(k.skill_growth_score) AS skill_growth_score,

    COALESCE(AVG(ep.contribution_score), 0) AS avg_project_score,
    COUNT(DISTINCT t.training_id) AS trainings_completed,
    AVG(a.actual_rating) AS actual_rating

FROM KPI_Record k
LEFT JOIN Employee_Project ep 
       ON k.emp_id = ep.emp_id
LEFT JOIN Training_Record t 
       ON k.emp_id = t.emp_id
JOIN Appraisal a 
     ON k.emp_id = a.emp_id 
    AND k.review_period = a.review_period

GROUP BY 
    k.emp_id,
    k.review_period
ORDER BY 
    k.emp_id,
    k.review_period;
"""

df_db = pd.read_sql(query, engine)

# -----------------------------
# 2. Load historical dataset
# -----------------------------
df_csv = pd.read_csv("synthetic_edge_employee_performance.csv")

# -----------------------------
# 3. Combine datasets
# -----------------------------
df_train = pd.concat([df_db, df_csv], ignore_index=True)
df_train = df_train.dropna()

# -----------------------------
# 4. Feature selection
# -----------------------------
features = [
    "productivity_score",
    "teamwork_score",
    "initiative_score",
    "attendance_rate",
    "skill_growth_score",
    "avg_project_score",
    "trainings_completed",
    "actual_rating"
]

X_train = df_train[features]

# -----------------------------
# 5. Scaling
# -----------------------------
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)

# -----------------------------
# 6. Train Isolation Forest (ONCE)
# -----------------------------
iso_forest = IsolationForest(
    n_estimators=200,
    contamination=0.08,
    random_state=42
)

iso_forest.fit(X_train_scaled)

# -----------------------------
# 7. Detect anomalies on DB data
# -----------------------------
X_db_scaled = scaler.transform(df_db[features])

df_db["anomaly_flag"] = iso_forest.predict(X_db_scaled)
df_db["anomaly_score"] = iso_forest.decision_function(X_db_scaled)

# Convert to readable format
df_db["is_anomaly"] = df_db["anomaly_flag"].apply(
    lambda x: 1 if x == -1 else 0
)

# -----------------------------
# 8. Save results
# -----------------------------
df_db.to_csv("employee_anomaly_results_db.csv", index=False)

print("✅ Hybrid anomaly detection completed successfully")

from sqlalchemy import text

df_anomalies = df_db[df_db["is_anomaly"] == 1]

with engine.begin() as conn:
    for _, row in df_anomalies.iterrows():
        conn.execute(
            text("""
                INSERT INTO Employee_Anomaly
                (emp_id, review_period, anomaly_score, is_anomaly)
                VALUES (:emp_id, :review_period, :anomaly_score, :is_anomaly)
            """),
            {
                "emp_id": int(row["emp_id"]),
                "review_period": row["review_period"],
                "anomaly_score": float(row["anomaly_score"]),
                "is_anomaly": int(row["is_anomaly"])
            }
        )
from sqlalchemy import text

df_anomalies = df_db[df_db["is_anomaly"] == 1]

with engine.begin() as conn:
    for _, row in df_anomalies.iterrows():
        conn.execute(
            text("""
                INSERT INTO Employee_Anomaly
                (emp_id, review_period, anomaly_score, is_anomaly)
                VALUES (:emp_id, :review_period, :anomaly_score, :is_anomaly)
            """),
            {
                "emp_id": int(row["emp_id"]),
                "review_period": row["review_period"],
                "anomaly_score": float(row["anomaly_score"]),
                "is_anomaly": int(row["is_anomaly"])
            }
        )
