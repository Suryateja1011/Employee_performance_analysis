import pandas as pd
import numpy as np

np.random.seed(42)

def generate_samples(n, performance_level):
    data = []

    for _ in range(n):
        if performance_level == "low":
            productivity = np.random.uniform(30, 45)
            teamwork = np.random.uniform(30, 45)
            initiative = np.random.uniform(30, 45)
            attendance = np.random.uniform(60, 75)
            skill_growth = np.random.uniform(30, 45)
            avg_project = np.random.uniform(0, 30)
            trainings = np.random.randint(0, 2)
            rating = np.random.uniform(1.5, 2.5)

        elif performance_level == "medium":
            productivity = np.random.uniform(50, 70)
            teamwork = np.random.uniform(50, 70)
            initiative = np.random.uniform(50, 70)
            attendance = np.random.uniform(75, 90)
            skill_growth = np.random.uniform(50, 70)
            avg_project = np.random.uniform(30, 60)
            trainings = np.random.randint(1, 4)
            rating = np.random.uniform(2.5, 3.5)

        else:  # high
            productivity = np.random.uniform(75, 95)
            teamwork = np.random.uniform(75, 95)
            initiative = np.random.uniform(75, 95)
            attendance = np.random.uniform(90, 100)
            skill_growth = np.random.uniform(75, 95)
            avg_project = np.random.uniform(60, 100)
            trainings = np.random.randint(3, 7)
            rating = np.random.uniform(3.5, 4.8)

        data.append([
            productivity,
            teamwork,
            initiative,
            attendance,
            skill_growth,
            avg_project,
            trainings,
            rating
        ])

    return data


# ----------------------------
# Generate dataset
# ----------------------------

low = generate_samples(100, "low")
medium = generate_samples(200, "medium")
high = generate_samples(100, "high")

columns = [
    "productivity_score",
    "teamwork_score",
    "initiative_score",
    "attendance_rate",
    "skill_growth_score",
    "avg_project_score",
    "trainings_completed",
    "actual_rating"
]

df = pd.DataFrame(low + medium + high, columns=columns)

# Shuffle rows
df = df.sample(frac=1).reset_index(drop=True)

# Save
df.to_csv("synthetic_edge_employee_performance.csv", index=False)

print("Dataset created:", df.shape)
print(df.head())
