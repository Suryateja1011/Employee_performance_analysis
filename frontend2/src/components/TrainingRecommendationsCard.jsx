import React from "react";
import { BookOpen } from "lucide-react";

const TrainingRecommendationsCard = ({ employeeName, recommendations }) => {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border">
      <div className="flex items-center gap-2 mb-3">
        <BookOpen className="text-indigo-600" size={20} />
        <h4 className="text-lg font-bold">Training Recommendations</h4>
      </div>

      <p className="text-sm text-slate-500 mb-4">
        For{" "}
        <span className="font-semibold text-indigo-600">
          {employeeName || "Employee"}
        </span>
      </p>

      {recommendations.length === 0 ? (
        <p className="text-sm text-slate-500">
          No recommendations available.
        </p>
      ) : (
        recommendations.map((rec, i) => (
          <div key={i} className="border-b py-3 last:border-b-0">
            <p className="font-semibold">{rec.course}</p>

            <p className="text-sm text-slate-500">
              Improves:{" "}
              {rec.target_skills
                ? rec.target_skills.join(", ")
                : rec.target_skill}
            </p>

            <p className="text-emerald-600 font-bold">
              Expected Improvement: {rec.expected_improvement}
            </p>
            {rec.reason && (
  <p className="mt-1 text-xs text-slate-600 italic">
    Reason: {rec.reason}
  </p>
)}
          </div>
        ))
      )}
    </div>
  );
};

export default TrainingRecommendationsCard;


