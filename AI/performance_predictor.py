import pandas as pd
import numpy as np
import mysql.connector
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib
import datetime

# -----------------------------------
# 1. CONNECT TO DATABASE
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
# 2. PREPARE FEATURES + LABEL
# -----------------------------------

FEATURES = [
    'productivity_score',
    'teamwork_score',
    'initiative_score',
    'attendance_rate',
    'skill_growth_score',
    'avg_project_score',
    'trainings_completed'
]

X = df[FEATURES]
y = df['actual_rating']

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# -----------------------------------
# 3. TRAIN RANDOM FOREST MODEL
# -----------------------------------

model = RandomForestRegressor(
    n_estimators=200,
    random_state=42
)

model.fit(X_train, y_train)

# -----------------------------------
# 4. MODEL EVALUATION
# -----------------------------------

y_pred = model.predict(X_test)

mae = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
r2 = r2_score(y_test, y_pred)

print("\n====== MODEL ACCURACY ======")
print("MAE :", round(mae, 4))
print("RMSE:", round(rmse, 4))
print("R²  :", round(r2, 4))
print("=============================\n")

# -----------------------------------
# 5. SAVE MODEL
# -----------------------------------

joblib.dump(model, "performance_model_v1.pkl")
print("Model saved as performance_model_v1.pkl")

# -----------------------------------
# 6. VISUALIZATIONS
# -----------------------------------

sns.set(style="whitegrid")

# 6.1 Actual vs Predicted
plt.figure()
plt.scatter(y_test, y_pred)
plt.xlabel("Actual Rating")
plt.ylabel("Predicted Rating")
plt.title("Actual vs Predicted Ratings")
plt.show()

# 6.2 Residuals Distribution
residuals = y_test - y_pred
plt.figure()
sns.histplot(residuals, kde=True)
plt.title("Residuals Distribution")
plt.xlabel("Prediction Error")
plt.show()

# 6.3 Feature Importance
importances = model.feature_importances_
feat_df = pd.DataFrame({
    "Feature": FEATURES,
    "Importance": importances
}).sort_values(by="Importance", ascending=False)

plt.figure()
sns.barplot(x="Importance", y="Feature", data=feat_df)
plt.title("Feature Importance (Random Forest)")
plt.show()

# -----------------------------------
# 7. UPDATE / INSERT PREDICTIONS INTO DB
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
INSERT INTO AI_Prediction
(emp_id, review_period, predicted_rating, prediction_date, difference, model_version)
VALUES (%s, %s, %s, %s, %s, %s);
"""

for _, row in df.iterrows():

    x = row[FEATURES].values.reshape(1, -1)
    predicted = model.predict(x)[0]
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

