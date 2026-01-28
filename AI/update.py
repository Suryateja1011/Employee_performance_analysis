from sqlalchemy import create_engine, text
import pandas as pd

engine = create_engine(
    "mysql+pymysql://root:root123@localhost/employee_performance_db"
)

df = pd.read_csv("employee_anomaly_reasons.csv")

update_sql = text("""
UPDATE Employee_Anomaly
SET
    anomaly_reason = :anomaly_reason,
    severity_level = :severity_level
WHERE emp_id = :emp_id
  AND review_period = :review_period
""")

with engine.begin() as conn:
    for _, row in df.iterrows():
        conn.execute(
            update_sql,
            {
                "emp_id": int(row["emp_id"]),
                "review_period": row["review_period"],
                "anomaly_reason": row["anomaly_reason"],
                "severity_level": row["severity_level"]
            }
        )

print("✅ Anomaly reasons & severity successfully updated")

