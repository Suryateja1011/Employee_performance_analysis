import pandas as pd
import mysql.connector
import joblib
import datetime

# ===================================
# 1. CONFIG
# ===================================

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "root123",
    "database": "employee_performance_db"
}

MODEL_PATH = "performance_model_v2.pkl"
MODEL_VERSION = "v2"

FEATURES = [
    "productivity_score",
    "teamwork_score",
    "initiative_score",
    "attendance_rate",
    "skill_growth_score",
    "avg_project_score",
    "trainings_completed"
]

# ===================================
# 2. LOAD MODEL
# ===================================

model = joblib.load(MODEL_PATH)
print("Loaded model:", MODEL_PATH)

# ===================================
# 3. LOAD DATA FROM DATABASE
# ===================================

conn = mysql.connector.connect(**DB_CONFIG)

query = """
SELECT 
    k.emp_id,
    k.review_period,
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
    k.kpi_id, a.actual_rating;
"""

df = pd.read_sql(query, conn)
print("Rows loaded:", df.shape[0])

# ===================================
# 4. PREDICT USING MODEL v2
# ===================================

X = df[FEATURES]
df["predicted_rating"] = model.predict(X)
df["difference"] = df["actual_rating"] - df["predicted_rating"]

# ===================================
# 5. UPDATE / INSERT INTO AI_Prediction
# ===================================

cursor = conn.cursor()

update_query = """
UPDATE AI_Prediction
SET predicted_rating = %s,
    prediction_date = %s,
    difference = %s
WHERE emp_id = %s
  AND review_period = %s
  AND model_version = %s;
"""

insert_query = """
INSERT INTO AI_Prediction
(emp_id, review_period, predicted_rating, prediction_date, difference, model_version)
VALUES (%s, %s, %s, %s, %s, %s);
"""

today = datetime.date.today()

for _, row in df.iterrows():
    params_update = (
        round(float(row["predicted_rating"]), 3),
        today,
        round(float(row["difference"]), 3),
        row["emp_id"],
        row["review_period"],
        MODEL_VERSION
    )

    cursor.execute(update_query, params_update)

    if cursor.rowcount == 0:
        cursor.execute(insert_query, (
            row["emp_id"],
            row["review_period"],
            round(float(row["predicted_rating"]), 3),
            today,
            round(float(row["difference"]), 3),
            MODEL_VERSION
        ))

conn.commit()
cursor.close()
conn.close()

print("AI_Prediction table updated using model v2 successfully.")
