from flask import Flask, request, jsonify
import joblib
import numpy as np
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Load your trained model
model = joblib.load("C:\\Users\\Surya Teja S\\Desktop\\lab el 5th sem\\AI\\performance_model_v2.pkl")

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json
    # Extract features in the exact same order as used during training
    features = np.array([[
        data['productivity_score'],
        data['teamwork_score'],
        data['initiative_score'],
        data['attendance_rate'],
        data['skill_growth_score'],
        data['avg_project_score'],
        data['trainings_completed']
    ]])
    
    prediction = model.predict(features)
    return jsonify({'predicted_rating': round(prediction[0], 2)})

if __name__ == '__main__':
    app.run(port=5001) # Running on 5001 to avoid conflict with Node.js