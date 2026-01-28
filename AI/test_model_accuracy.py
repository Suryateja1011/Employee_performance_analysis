import pandas as pd
import numpy as np
import mysql.connector
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib
import datetime

model = joblib.load("performance_model_v1.pkl")
print("Loaded model: performance_model_v1.pkl")

# -----------------------------------
# 2. CONNECT + LOAD DATA
# -----------------------------------

conn = mysql.connector.connect(
    host="localhost",
    user="root",
    password="root123",
    database="employee_performance_db"
)

query = """
SELECT 
    k.emp_id,
    k.review_period,
    k.productivity_score,
    k.teamwork_score,
    k.initiative_score,
    k.attendance_rate,
    k.skill_growth_score,
    k.total_score,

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
print("Data loaded:", df.shape)

# -----------------------------------
# 3. FEATURES + LABEL
# -----------------------------------

X = df[['productivity_score', 'teamwork_score', 'initiative_score',
        'attendance_rate', 'skill_growth_score', 'total_score',
        'avg_project_score', 'trainings_completed']]

y_true = df['actual_rating']

# -----------------------------------
# 4. PREDICT
# -----------------------------------

y_pred = model.predict(X)

# -----------------------------------
# 5. ACCURACY METRICS
# -----------------------------------

mae = mean_absolute_error(y_true, y_pred)
rmse = np.sqrt(mean_squared_error(y_true, y_pred))
r2 = r2_score(y_true, y_pred)

print("\n====== MODEL ACCURACY ======")
print("MAE :", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R²  :", round(r2, 4))
print("=============================\n")

# -----------------------------------
# 6. UPDATE / INSERT PREDICTIONS
# -----------------------------------

cursor = conn.cursor()
model_version = "v1"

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
INSERT INTO AI_Prediction(emp_id, review_period, predicted_rating, prediction_date, difference, model_version)
VALUES (%s, %s, %s, %s, %s, %s);
"""

for idx, row in df.iterrows():

    x = row[['productivity_score','teamwork_score','initiative_score',
             'attendance_rate','skill_growth_score','total_score',
             'avg_project_score','trainings_completed']]

    predicted = model.predict(pd.DataFrame([x], columns=X.columns))[0]
    difference = row['actual_rating'] - predicted

    params_update = (
        round(float(predicted), 3),
        datetime.date.today(),
        round(float(difference), 3),
        row['emp_id'],
        row['review_period'],
        model_version
    )

    cursor.execute(update_query, params_update)

    if cursor.rowcount == 0:
        cursor.execute(insert_query, (
            row['emp_id'],
            row['review_period'],
            round(float(predicted), 3),
            datetime.date.today(),
            round(float(difference), 3),
            model_version
        ))

conn.commit()
cursor.close()
conn.close()

print("Predictions updated/inserted successfully.")

# -----------------------------------
# 7. Display comparison
# -----------------------------------

comparison = pd.DataFrame({
    "emp_id": df["emp_id"],
    "review_period": df["review_period"],
    "Actual Rating": y_true,
    "Predicted Rating": y_pred
})

print(comparison.head(15))
