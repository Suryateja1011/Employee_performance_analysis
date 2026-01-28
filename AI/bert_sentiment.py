import pandas as pd
import mysql.connector
from transformers import AutoTokenizer, AutoModelForSequenceClassification
import torch

# --------------------------------------------------
# 1. CONNECT TO DATABASE
# --------------------------------------------------

conn = mysql.connector.connect(
    host="localhost",
    user="root",
    password="root123",
    database="employee_performance_db"
)

cursor = conn.cursor()

# --------------------------------------------------
# 2. LOAD FEEDBACK TEXT
# --------------------------------------------------

query = """
SELECT feedback_id, emp_id, reviewer_id, feedback_text
FROM Feedback;
"""

df = pd.read_sql(query, conn)
print("Loaded feedback records:", df.shape)

# --------------------------------------------------
# 3. LOAD BERT MODEL
# --------------------------------------------------

model_name = "nlptown/bert-base-multilingual-uncased-sentiment"

tokenizer = AutoTokenizer.from_pretrained(model_name)
model = AutoModelForSequenceClassification.from_pretrained(model_name)

# --------------------------------------------------
# 4. FUNCTION: compute BERT sentiment
# --------------------------------------------------

def bert_sentiment(text):
    # Tokenize
    inputs = tokenizer(text, return_tensors="pt", truncation=True, padding=True)

    # Model prediction
    outputs = model(**inputs)

    # Softmax to get probabilities
    probabilities = torch.softmax(outputs.logits, dim=1)

    # Star rating (1 to 5)
    star_rating = torch.argmax(probabilities, dim=1).item() + 1

    # Convert 1–5 stars → -1 to +1 sentiment
    sentiment_map = {
        1: -1.0,
        2: -0.5,
        3:  0.0,
        4:  0.5,
        5:  1.0
    }

    return sentiment_map[star_rating]

# --------------------------------------------------
# 5. UPDATE FEEDBACK TABLE
# --------------------------------------------------

update_query = """
UPDATE Feedback
SET sentiment_score = %s
WHERE feedback_id = %s;
"""

for index, row in df.iterrows():
    score = bert_sentiment(row["feedback_text"])
    cursor.execute(update_query, (score, row["feedback_id"]))

conn.commit()
cursor.close()
conn.close()

print("BERT sentiment scores updated successfully.")
