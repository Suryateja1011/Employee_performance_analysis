const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// -------------------- DATABASE POOL --------------------
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "root123",
  database: "employee_performance_db",
  waitForConnections: true,
  connectionLimit: 10
});

const SKILL_TRAINING_MAP = {
  initiative: [
    { course: "Agile Methodology Certification", improvement: "+6%" },
    { course: "Leadership Skills Workshop", improvement: "+5%" }
  ],
  teamwork: [
    { course: "Effective Team Collaboration", improvement: "+5%" }
  ],
  learning: [
    { course: "Cloud Computing Essentials", improvement: "+6%" }
  ],
  technical: [
    { course: "Advanced Python Programming", improvement: "+5%" }
  ],
  communication: [
    { course: "Business Communication Skills", improvement: "+4%" }
  ]
};
function generateTrainingRecommendations(emp = {}) {
  const recommendations = [];

  const initiative = emp.initiative_score ?? 100;
  const teamwork = emp.teamwork_score ?? 100;
  const learning = emp.skill_growth_score ?? 100;
  const project = emp.avg_project_score ?? 100;
  const sentiment = emp.avg_sentiment ?? 1;

  // Initiative → Leadership
  if (initiative < 70) {
    recommendations.push({
      course: "Leadership Skills Workshop",
      target_skills: ["initiative"],
      expected_improvement: "+6%",
      reason: `Initiative score is ${initiative}, below expected threshold`
    });
  }

  // Teamwork → Agile
  if (teamwork < 70) {
    recommendations.push({
      course: "Agile Methodology Certification",
      target_skills: ["teamwork"],
      expected_improvement: "+5%",
      reason: `Teamwork score is ${teamwork}, indicating collaboration gaps`
    });
  }

  // Skill growth / Learning
  if (learning < 75) {
    recommendations.push({
      course: "Cloud Computing Essentials",
      target_skills: ["skill growth"],
      expected_improvement: "+6%",
      reason: `Skill growth score is ${learning}, suggesting upskilling need`
    });
  }

  // Project / Technical performance
  if (project < 65) {
    recommendations.push({
      course: "Advanced Python Programming",
      target_skills: ["technical skills"],
      expected_improvement: "+5%",
      reason: `Project contribution score is ${project}, below optimal range`
    });
  }

  // Communication (Sentiment-based)
  if (sentiment < 0.4) {
    recommendations.push({
      course: "Business Communication Skills",
      target_skills: ["communication"],
      expected_improvement: "+4%",
      reason: `Average feedback sentiment is ${sentiment}, indicating communication issues`
    });
  }

  // Fallback recommendation
  if (recommendations.length === 0) {
    recommendations.push({
      course: "Continuous Professional Development Program",
      target_skills: ["overall performance"],
      expected_improvement: "+3%",
      reason: "No critical skill gaps detected; recommended for continuous improvement"
    });
  }

  return recommendations.slice(0, 5);
}



// Verify DB
db.getConnection((err, conn) => {
  if (err) {
    console.error("❌ DB Connection Failed:", err.message);
  } else {
    console.log("✅ MySQL Connected");
    conn.release();
  }
});
function getPreviousPeriod(period) {
  const [year, q] = period.split('-Q');
  const quarter = parseInt(q);

  if (quarter === 1) {
    return `${parseInt(year) - 1}-Q4`;
  }
  return `${year}-Q${quarter - 1}`;
}

// -------------------- ROUTES --------------------

/**
 * 1. EMPLOYEE DETAILS
 */
app.get('/api/employees/details', (req, res) => {
  const sql = `
    SELECT 
      e.emp_id,          -- ✅ ADD THIS
      e.name,
      e.designation,
      d.name AS dept,
      e.status
    FROM Employee e
    LEFT JOIN Department d ON e.department_id = d.department_id
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});


/**
 * 2. DEPARTMENT PERFORMANCE
 */
app.get("/api/dept-stats", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        d.name AS dept,
        ROUND(AVG(k.total_score), 2) AS avg_score
      FROM Department d
      JOIN Employee e ON d.department_id = e.department_id
      JOIN KPI_Record k ON e.emp_id = k.emp_id
      GROUP BY d.name
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 3. ACTUAL vs PREDICTED
 */
/**
 * 3. ACTUAL vs PREDICTED (Fixed for Unique Names)
 */
app.get("/api/performance-comparison", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
    e.name,
    ROUND(AVG(a.actual_rating), 2) AS actual_rating,
    ROUND(AVG(p.predicted_rating), 2) AS predicted_rating
    FROM Employee e
    JOIN Appraisal a ON e.emp_id = a.emp_id
    JOIN AI_Prediction p ON e.emp_id = p.emp_id 
    AND a.review_period = p.review_period 
    WHERE a.review_period = '2024-Q2' 
    GROUP BY e.emp_id, e.name
    ORDER BY actual_rating DESC;
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 4. QUARTERLY TREND
 */
app.get("/api/quarterly-comparison", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        review_period AS quarter,
        ROUND(AVG(actual_rating), 2) AS avg_rating
      FROM Appraisal
      WHERE review_period LIKE '2024%'
      GROUP BY review_period
      ORDER BY review_period
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 5. TOP PERFORMERS (Filtered by Quarter)
 */
app.get("/api/top-performers", async (req, res) => {
  const { quarter } = req.query; // Get quarter from request: e.g., '2024-Q1'
  
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        e.name,
        d.name AS dept,
        ROUND(AVG(p.predicted_rating), 2) AS rating
      FROM Employee e
      JOIN Department d ON e.department_id = d.department_id
      JOIN AI_Prediction p ON e.emp_id = p.emp_id
      WHERE p.review_period = ?  -- Filter by the selected quarter
      GROUP BY e.emp_id, e.name, d.name
      ORDER BY rating DESC
      LIMIT 100
    `, [quarter || '2024-Q1']); // Default to Q1 if no quarter is provided
    
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 6. EMPLOYEE SENTIMENT
 */
app.get("/api/sentiment/employee", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        e.emp_id,
        e.name,
        ROUND(AVG(f.sentiment_score), 2) AS avg_sentiment,
        COUNT(*) AS total_reviews
      FROM Employee e
      JOIN Feedback f ON e.emp_id = f.emp_id
      GROUP BY e.emp_id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
/**
 * 13. INDIVIDUAL EMPLOYEE SENTIMENT (With Dynamic Limit)
 */
app.get("/api/sentiment/employee-avg", async (req, res) => {
  const limit = req.query.limit === 'all' ? 1000 : parseInt(req.query.limit) || 10;
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        e.emp_id, e.name,
        ROUND(AVG(f.sentiment_score), 2) as avg_sentiment,
        COUNT(f.feedback_id) as total_comments
      FROM Feedback f
      JOIN Employee e ON f.emp_id = e.emp_id
      GROUP BY e.emp_id, e.name
      ORDER BY avg_sentiment DESC
      LIMIT ?
    `, [limit]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch employee sentiment" });
  }
});

/**
 * 14. GET SPECIFIC FEEDBACKS FOR POPUP
 */
app.get("/api/employee-feedback/:id", async (req, res) => {
  const empId = req.params.id;
  try {
    // We remove review_date since it doesn't exist in your table
    const [rows] = await db.promise().query(
      "SELECT feedback_text, sentiment_score FROM Feedback WHERE emp_id = ?",
      [empId]
    );
    res.json(rows);
  } catch (err) {
    console.error("SQL Error:", err.sqlMessage || err);
    res.status(500).json({ error: "Database query failed" });
  }
});
/**
 * 8. SENTIMENT vs PERFORMANCE
 */
app.get("/api/sentiment/performance", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        e.name,
        ROUND(AVG(f.sentiment_score), 2) AS avg_sentiment,
        ROUND(AVG(a.actual_rating), 2) AS avg_rating
      FROM Employee e
      JOIN Feedback f ON e.emp_id = f.emp_id
      JOIN Appraisal a ON e.emp_id = a.emp_id
      GROUP BY e.emp_id
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 9. EMPLOYEE PROFILE (Fixed & Robust)
 */
app.get("/api/employee/profile/:empId", async (req, res) => {
  const empId = req.params.empId;
  try {
    // 1. Employee & Department Info 
    const [employee] = await db.promise().query(`
      SELECT e.emp_id, e.name, e.designation, e.status, d.name AS dept
      FROM Employee e 
      LEFT JOIN Department d ON e.department_id = d.department_id
      WHERE e.emp_id = ?`, [empId]);

    // 2. Latest KPI Record 
    const [kpi] = await db.promise().query(`
      SELECT productivity_score, teamwork_score, initiative_score, 
             attendance_rate, skill_growth_score, total_score
      FROM KPI_Record 
      WHERE emp_id = ? 
      ORDER BY review_period DESC LIMIT 1`, [empId]);

    // 3. Projects (Requires joining junction table with Project table) [cite: 45, 48]
    const [projects] = await db.promise().query(`
      SELECT p.project_name, ep.role, ep.feedback_score as performance_rating
      FROM Employee_Project ep
      JOIN Project p ON ep.project_id = p.project_id
      WHERE ep.emp_id = ?`, [empId]);

    // 4. Training History [cite: 63]
    const [trainings] = await db.promise().query(`
      SELECT course_name, completion_date, score
      FROM Training_Record 
      WHERE emp_id = ?`, [empId]);

    res.json({ 
      employee: employee[0], 
      kpi: kpi[0] || null, 
      projects: projects || [], 
      trainings: trainings || [] 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database query failed", details: err.message });
  }
});

/**
 * 10. EMPLOYEE PROFILE
 */
app.get("/api/employee/profile/:empId", async (req, res) => {
  const empId = req.params.empId;

  try {
    const [[employee]] = await db.promise().query(`
      SELECT 
        e.emp_id, e.name, e.designation, e.status,
        d.name AS dept
      FROM Employee e
      LEFT JOIN Department d ON e.department_id = d.department_id
      WHERE e.emp_id = ?
    `, [empId]);

    const [[kpi]] = await db.promise().query(`
      SELECT *
      FROM KPI_Record
      WHERE emp_id = ?
      ORDER BY review_period DESC
      LIMIT 1
    `, [empId]);

    const [projects] = await db.promise().query(`
      SELECT project_name, role, performance_rating
      FROM Project_Assignment
      WHERE emp_id = ?
    `, [empId]);

    const [trainings] = await db.promise().query(`
      SELECT course_name, completion_date
      FROM Training_Record
      WHERE emp_id = ?
    `, [empId]);

    res.json({ employee, kpi, projects, trainings });
  } catch (err) {
    res.status(500).json({ error: "Profile fetch failed" });
  }
});
/**
 * 11. PROJECT LOAD DISTRIBUTION
 */
app.get("/api/analytics/project-load", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
  e.name,
  COUNT(ep.project_id) as project_count,
  ROUND(AVG(ep.feedback_score), 2) as avg_feedback
FROM Employee e
JOIN Employee_Project ep ON e.emp_id = ep.emp_id
GROUP BY e.emp_id, e.name
ORDER BY project_count DESC -- Show people with the most projects first
LIMIT 30
    `);
    
    // Recharts Treemap requires 'name' and 'size'
    const formattedData = rows.map(item => ({
      name: item.name,
      size: item.project_count,
      feedback: item.avg_feedback,
    }));

    res.json(formattedData);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch project load" });
  }
});
/**
 * 12. DEPARTMENT SENTIMENT BREAKDOWN (BERT Discrete Values)
 */
app.get("/api/sentiment/dept-breakdown", async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        d.name AS dept,
        SUM(CASE WHEN f.sentiment_score = 1 THEN 1 ELSE 0 END) AS positive,
        SUM(CASE WHEN f.sentiment_score = 0.5 THEN 1 ELSE 0 END) AS neutral,
        SUM(CASE WHEN f.sentiment_score = 0 THEN 1 ELSE 0 END) AS negative
      FROM Feedback f
      JOIN Employee e ON f.emp_id = e.emp_id
      JOIN Department d ON e.department_id = d.department_id
      GROUP BY d.name
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "BERT data fetch failed", details: err.message });
  }
});

//13.Anomaly Detection
app.get('/api/anomalies', (req, res) => {
  const sql = `
    SELECT 
  e.emp_id,
  MAX(e.name) AS name,
  MAX(d.name) AS dept,
  MAX(e.designation) AS designation,

  a.review_period,
  MAX(a.severity_level) AS severity_level,
  MAX(a.anomaly_reason) AS anomaly_reason,

  -- KPI scores (quarter-based)
  MAX(k.productivity_score) AS productivity_score,
  MAX(k.teamwork_score) AS teamwork_score,
  MAX(k.initiative_score) AS initiative_score,
  MAX(k.attendance_rate) AS attendance_rate,
  MAX(k.skill_growth_score) AS skill_growth_score,

  -- Project contribution (overall)
  AVG(ep.contribution_score) AS avg_project_score,

  -- Training (overall)
  COUNT(DISTINCT t.training_id) AS trainings_completed,

  -- Appraisal (quarter-based)
  MAX(ap.actual_rating) AS actual_rating

FROM employee_anomaly a
JOIN employee e ON a.emp_id = e.emp_id
LEFT JOIN department d ON e.department_id = d.department_id

LEFT JOIN kpi_record k
  ON a.emp_id = k.emp_id
 AND a.review_period = k.review_period

LEFT JOIN employee_project ep
  ON a.emp_id = ep.emp_id

LEFT JOIN training_record t
  ON a.emp_id = t.emp_id

LEFT JOIN appraisal ap
  ON a.emp_id = ap.emp_id
 AND a.review_period = ap.review_period

WHERE a.is_anomaly = 1
GROUP BY a.emp_id, a.review_period
ORDER BY a.review_period DESC;

  `;

  db.query(sql, (err, rows) => {
    if (err) {
      console.error('Anomaly SQL Error:', err);
      return res.status(500).json({ error: err.message });
    }

    const grouped = {};

    rows.forEach(r => {
      const key = `${r.emp_id}_${r.review_period}`;

      if (!grouped[key]) {
        grouped[key] = {
          emp_id: r.emp_id,
          name: r.name,
          dept: r.dept,
          designation: r.designation,
          review_period: r.review_period,
          severity_level: r.severity_level,
          anomaly_reason: r.anomaly_reason,

          kpis: [
            { name: 'Productivity', value: r.productivity_score },
            { name: 'Teamwork', value: r.teamwork_score },
            { name: 'Initiative', value: r.initiative_score },
            { name: 'Attendance', value: r.attendance_rate },
            { name: 'Skill Growth', value: r.skill_growth_score },
            { name: 'Project Contribution', value: r.avg_project_score },
            { name: 'Actual Rating', value: r.actual_rating },
            { name: 'Trainings Completed', value: r.trainings_completed }
          ].filter(k => k.value !== null)
        };
      }
    });

    res.json(Object.values(grouped));
  });
});
app.get("/api/training-recommendations/:empId", async (req, res) => {
  const empId = req.params.empId;

  try {
    const [rows] = await db.promise().query(
      `
      SELECT
  e.name AS employee_name,
  AVG(k.initiative_score) AS initiative_score,
  AVG(k.teamwork_score) AS teamwork_score,
  AVG(k.skill_growth_score) AS skill_growth_score,
  COALESCE(AVG(ep.contribution_score), 0) AS avg_project_score,
  COALESCE(AVG(f.sentiment_score), 0.5) AS avg_sentiment
FROM Employee e
LEFT JOIN KPI_Record k ON e.emp_id = k.emp_id
LEFT JOIN Employee_Project ep ON e.emp_id = ep.emp_id
LEFT JOIN Feedback f ON e.emp_id = f.emp_id
WHERE e.emp_id = ?
      `,
      [empId]
    );

    // 🔴 SAFETY CHECK
    if (!rows || rows.length === 0 || !rows[0]) {
      return res.json({
        emp_id: empId,
        recommendations: []
      });
    }

    const empData = rows[0];

    const recommendations = generateTrainingRecommendations(empData);

    res.json({
  emp_id: empId,
  employee_name: empData.employee_name,
  recommendations
});


  } catch (err) {
    console.error("Training recommendation error:", err);
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});



// -------------------- SERVER --------------------
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
