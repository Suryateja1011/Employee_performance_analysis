import pandas as pd

# Load anomaly results
df = pd.read_csv("employee_anomaly_results_db.csv")

FEATURES = [
    "productivity_score",
    "teamwork_score",
    "initiative_score",
    "attendance_rate",
    "skill_growth_score",
    "avg_project_score",
    "trainings_completed",
    "actual_rating"
]

# Only normal employees for baseline
normal_df = df[df["is_anomaly"] == 0]

mean = normal_df[FEATURES].mean()
std = normal_df[FEATURES].std()

Z_THRESHOLD = 1.2   # sensitivity (1.0–1.5 works well)

def generate_reason(row):
    reasons = []

    for feature in FEATURES:
        if std[feature] == 0:
            continue

        z_score = (row[feature] - mean[feature]) / std[feature]

        if z_score < -Z_THRESHOLD:
            reasons.append(f"Unusually low {feature.replace('_', ' ')}")

        elif z_score > Z_THRESHOLD:
            reasons.append(f"Unusually high {feature.replace('_', ' ')}")

    if not reasons:
        reasons.append("Rare multivariate performance pattern")

    return ", ".join(reasons)


# Apply only to anomalies
df["anomaly_reason"] = df.apply(
    lambda row: generate_reason(row) if row["is_anomaly"] == 1 else None,
    axis=1
)

# Severity label
def severity(score):
    if score <= -0.10:
        return "High"
    elif score <= -0.05:
        return "Medium"
    return "Low"

df["severity_level"] = df["anomaly_score"].apply(severity)

# Save result
df[df["is_anomaly"] == 1].to_csv(
    "employee_anomaly_reasons.csv",
    index=False
)

print("✅ Explainable anomaly reasoning generated successfully")
