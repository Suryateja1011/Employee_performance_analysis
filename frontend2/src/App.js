import React, { useState, useEffect } from 'react';
import axios from 'axios';
import TrainingRecommendationsCard from "./components/TrainingRecommendationsCard";

import { 
  LayoutDashboard, Users, TrendingUp, Award, Search, AlertCircle 
} from 'lucide-react';
import { 
  BarChart, Bar,
  XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
  Radar, RadarChart,
  PolarGrid, PolarAngleAxis,
  Legend,
  ScatterChart, Scatter,
  Treemap,
  Cell
} from 'recharts';
const CustomizedTreemapContent = (props) => {
  const { x, y, width, height, name, feedback } = props;

  // Color Logic: Dark Indigo for high performance, Amber/Red for low
  const color = feedback >= 4.5 ? '#312e81' : 
                feedback >= 3.5 ? '#4f46e5' : 
                feedback >= 2.5 ? '#818cf8' : '#fbbf24';

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: color,
          stroke: '#fff',
          strokeWidth: 2,
        }}
      />
      {width > 40 && height > 20 && (
        <text x={x + 5} y={y + 15} fill="#fff" fontSize={11} fontWeight="600">
          {name}
        </text>
      )}
    </g>
  );
};
const App = () => {
  const [selectedEmpId, setSelectedEmpId] = useState(null);
const [employeeName, setEmployeeName] = useState("");
const [recommendations, setRecommendations] = useState([]);
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [employees, setEmployees] = useState([]);
  const [deptStats, setDeptStats] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [topPerformers, setTopPerformers] = useState([]);
  const [selectedQuarter, setSelectedQuarter] = useState('2024-Q1');
  const [searchTerm, setSearchTerm] = useState("");
  const [viewCount, setViewCount] = useState(15);
  const [sentimentLimit, setSentimentLimit] = useState(10);
  const [selectedEmpForFeedback, setSelectedEmpForFeedback] = useState(null);
  const [empComments, setEmpComments] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sentimentVsPerf, setSentimentVsPerf] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeProfile, setEmployeeProfile] = useState(null);
  const [projectLoad, setProjectLoad] = useState([]);
  const [sentimentBreakdown, setSentimentBreakdown] = useState([]);
  const [realTimePrediction, setRealTimePrediction] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [empSentiment, setEmpSentiment] = useState([]);
  const [formData, setFormData] = useState({
  productivity_score: 80, teamwork_score: 80, initiative_score: 80,
  attendance_rate: 95, skill_growth_score: 70, avg_project_score: 80, trainings_completed: 2
});
  useEffect(() => {
    axios.get('http://localhost:5000/api/employees/details').then(res => setEmployees(res.data));
    axios.get('http://localhost:5000/api/dept-stats').then(res => setDeptStats(res.data));
    axios.get('http://localhost:5000/api/performance-comparison').then(res => setComparison(res.data));
    axios.get('http://localhost:5000/api/sentiment/performance').then(res => setSentimentVsPerf(res.data));
    axios.get('http://localhost:5000/api/analytics/project-load').then(res => setProjectLoad(res.data));
    axios.get('http://localhost:5000/api/sentiment/dept-breakdown').then(res => {setSentimentBreakdown(res.data);
    })
    .catch(err => console.error("Error fetching sentiment breakdown:", err));
    axios.get('http://localhost:5000/api/anomalies').then(res => setAnomalies(res.data));
  }, []);
  useEffect(() => {
  if (employees.length > 0 && !selectedEmpId) {
    setSelectedEmpId(employees[0].emp_id);
  }
}, [employees, selectedEmpId]);
  useEffect(() => {
  if (!selectedEmpId) return;
  axios
    .get(`http://localhost:5000/api/training-recommendations/${selectedEmpId}`)
    .then(res => {
      setEmployeeName(res.data.employee_name || "Employee");
      setRecommendations(res.data.recommendations || []);
    })
    .catch(err => {
      console.error("Training recommendation error:", err);
      setRecommendations([]);
    });
}, [selectedEmpId]);

  useEffect(() => {
  axios.get(`http://localhost:5000/api/sentiment/employee-avg?limit=${sentimentLimit}`)
    .then(res => setEmpSentiment(res.data));
}, [sentimentLimit]);
const handleBarClick = (data) => {
  const payload = data?.activePayload?.[0]?.payload || data;

  if (!payload?.emp_id) {
    console.warn("emp_id not found in chart click", data);
    return;
  }

  setSelectedEmpId(payload.emp_id);
  setSelectedEmpForFeedback(payload.name);

  axios.get(`http://localhost:5000/api/employee-feedback/${payload.emp_id}`)
    .then(res => {
      setEmpComments(res.data);
      setIsModalOpen(true);
    })
    .catch(() => {
      alert("Could not fetch feedback");
    });
};

  useEffect(() => {
    if (!selectedEmployee) return;
    axios.get(`http://localhost:5000/api/employee/profile/${selectedEmployee}`)
      .then(res => setEmployeeProfile(res.data));
  }, [selectedEmployee]);
   useEffect(() => {
  axios.get(`http://localhost:5000/api/top-performers?quarter=${selectedQuarter}`)
    .then(res => setTopPerformers(res.data))
    .catch(err => console.error(err));
}, [selectedQuarter]);
  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.dept.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const handlePredict = async () => {
  try {
    const res = await axios.post('http://localhost:5001/predict', formData);
    setRealTimePrediction(res.data.predicted_rating);
  } catch (err) {
    alert("Prediction service not running! (Start predict.py)");
  }
};
  const SentimentTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 rounded-xl shadow-lg border text-sm">
          <p className="font-bold text-slate-800">{data.name}</p>
          <p className="text-indigo-600">Sentiment: {data.avg_sentiment}</p>
          <p className="text-emerald-600">Rating: {data.avg_rating}</p>
        </div>
      );
    }
    return null;
  };
  const uniqueAnomalies = anomalies.filter(
  (v, i, arr) =>
    i === arr.findIndex(
      t =>
        t.emp_id === v.emp_id &&
        t.review_period === v.review_period
    )
);
const severityColor = (level) => {
  if (level === 'High') return 'bg-red-100 text-red-700';
  if (level === 'Medium') return 'bg-amber-100 text-amber-700';
  return 'bg-emerald-100 text-emerald-700';
};

const hrAction = (level) => {
  if (level === 'High') return 'Immediate HR intervention required';
  if (level === 'Medium') return 'Manager review and coaching';
  return 'Monitor performance';
};

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      <nav className="w-72 bg-indigo-950 text-white flex flex-col shadow-2xl">
        <div className="p-8">
          <h1 className="text-2xl font-black tracking-tighter text-indigo-400 flex items-center gap-2">
            <Award size={32} /> AI-PERFORM
          </h1>
          <p className="text-xs text-indigo-300/50 mt-1 uppercase tracking-widest font-bold">Predictive HR Analytics</p>
        </div>
        <ul className="flex-1 px-4 space-y-2">
  {[
    { name: 'Dashboard', icon: <LayoutDashboard size={20}/> },
    { name: 'Employees', icon: <Users size={20}/> },
    { name: 'Analytics', icon: <TrendingUp size={20}/> },
    { name: 'Top Performers', icon: <Award size={20}/> },
     { name: 'Anomalies', icon: <AlertCircle size={20}/> },
  ].map(item => (
    <li 
      key={item.name} 
      className={`flex items-center gap-3 cursor-pointer p-4 rounded-xl transition-all duration-200 ${
        activeTab === item.name
          ? 'bg-indigo-600 shadow-lg shadow-indigo-900/50 text-white'
          : 'hover:bg-indigo-900 text-indigo-200'
      }`}
      onClick={() => setActiveTab(item.name)}
    >
      {item.icon}
      <span className="font-semibold">{item.name}</span>
    </li>
  ))}
</ul>
      </nav>

      <main className="flex-1 overflow-y-auto p-10">
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-4xl font-extrabold tracking-tight text-slate-800">{activeTab}</h2>
            <p className="text-slate-500 mt-1">Welcome back, HR Manager</p>
          </div>
          <div className="bg-amber-100 text-amber-700 px-4 py-2 rounded-lg border border-amber-200 flex items-center gap-2 text-sm font-bold">
            {/* <AlertCircle size={16}/> 2 Anomaly Alerts */}
          </div>
        </header>

      {activeTab === 'Dashboard' && (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
    {/* 1. Dept Performance (Left - spans 2 cols) */}
    <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
      <h4 className="text-lg font-bold mb-6">Departmentwise Performance (Avg KPI Score across all 4 Quarters )</h4>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={deptStats}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="dept" axisLine={false} tickLine={false} />
            <YAxis axisLine={false} tickLine={false} />
            <Tooltip />
            <Bar dataKey="avg_score" fill="#4f46e5" radius={[8, 8, 0, 0]} barSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>

    {/* 2. NEW: Project Load TreeMap (Right) */}
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
      <h4 className="font-bold text-lg mb-1">Project Load Distribution</h4>
      <p className="text-xs text-slate-400 mb-4">Box Size: Project Count | Color: Rating</p>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={projectLoad}
            dataKey="size"
            stroke="#fff"
            content={<CustomizedTreemapContent />}
          >
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-white p-2 border rounded shadow-sm text-xs">
                      <p className="font-bold">{payload[0].payload.name}</p>
                      <p>Projects: {payload[0].value}</p>
                      <p>Avg Feedback: {payload[0].payload.feedback}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
          </Treemap>
        </ResponsiveContainer>
      </div>
    </div>
    {/* Departmental Sentiment Tone */}
<div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
  <h4 className="text-lg font-bold mb-2">BERT Sentiment Analysis</h4>
  <p className="text-xs text-slate-400 mb-6">Mood classification (1.0 Pos | 0.5 Neu | 0.0 Neg)</p>
  
  <div className="h-80">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={sentimentBreakdown} layout="vertical" margin={{ left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
        <XAxis type="number" hide />
        <YAxis 
          dataKey="dept" 
          type="category" 
          axisLine={false} 
          tickLine={false} 
          tick={{fontSize: 12, fontWeight: 'bold', fill: '#475569'}}
        />
        <Tooltip 
           cursor={{fill: 'transparent'}}
           contentStyle={{borderRadius: '10px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
        />
        <Legend verticalAlign="top" align="right" iconType="circle" />
        
        {/* Positive (1.0) - Emerald Green */}
        <Bar dataKey="positive" stackId="a" fill="#10b981" name="Positive (1.0)" barSize={25} />
        
        {/* Neutral (0.5) - Amber */}
        <Bar dataKey="neutral" stackId="a" fill="#f59e0b" name="Neutral (0.5)" />
        
        {/* Negative (0.0) - Rose Red */}
        <Bar dataKey="negative" stackId="a" fill="#f43f5e" radius={[0, 4, 4, 0]} name="Negative (0.0)" />
      </BarChart>
    </ResponsiveContainer>
  </div>
</div>
    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
  <h4 className="text-xl font-bold mb-4">AI Performance Predictor</h4>
  <div className="grid grid-cols-2 gap-4">
    {Object.keys(formData).map((key) => (
      <div key={key}>
        <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{key.replace('_', ' ')}</label>
        <input 
          type="number" 
          className="w-full p-2 bg-slate-50 border rounded-lg"
          value={formData[key]}
          onChange={(e) => setFormData({...formData, [key]: parseFloat(e.target.value)})}
        />
      </div>
    ))}
  </div>
  <button 
    onClick={handlePredict}
    className="w-full mt-6 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition"
  >
    Calculate Predicted Rating
  </button>
  {realTimePrediction && (
    <div className="mt-6 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl text-center">
      <p className="text-indigo-600 font-semibold">Predicted Performance Rating</p>
      <h2 className="text-4xl font-black text-indigo-950">{realTimePrediction} / 5.0</h2>
    </div>
  )}
</div>
 <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

    {/* LEFT SIDE CONTENT */}
    <div className="lg:col-span-2 space-y-8">
      {/* Existing dashboard charts stay here */}
    </div>

    {/* RIGHT SIDE: Training Recommendations */}
    {/* RIGHT SIDE: Training Recommendations */}
<div className ="lg:col-span-2">
<div className="bg-white p-6 rounded-2xl shadow-sm border">

  {/* Employee Selector */}
  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
    Select Employee
  </label>

  <select
    className="w-full mb-4 p-2 border rounded-lg text-sm font-semibold"
    value={selectedEmpId || ""}
    onChange={(e) => setSelectedEmpId(Number(e.target.value))}
  >
    {employees.map(emp => (
      <option key={emp.emp_id} value={emp.emp_id}>
        {emp.name}
      </option>
    ))}
  </select>

  {/* Training Card */}
  <TrainingRecommendationsCard
    employeeName={employeeName}
    recommendations={recommendations}
  />
</div>
</div>
  </div>
  </div>
)}

        {activeTab === 'Employees' && (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20}/>
                <input 
                  type="text" 
                  placeholder="Search employees..." 
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border rounded-xl"
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold">
                <tr>
                  <th className="p-6">Employee Name</th>
                  <th className="p-6">Department</th>
                  <th className="p-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEmployees.map((emp, i) => (
                  <tr key={i} className="hover:bg-indigo-50/30 cursor-pointer" onClick={() => setSelectedEmployee(emp.emp_id)}>
                    <td className="p-6 font-bold">{emp.name}</td>
                    <td className="p-6">{emp.dept}</td>
                    <td className="p-6 text-emerald-600 font-bold">{emp.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {employeeProfile && (
  <div className="mt-8 bg-white p-8 rounded-3xl shadow-sm border">
    
    <h3 className="text-2xl font-bold text-indigo-600 mb-6">
      👤 {employeeProfile.employee.name}
    </h3>

    {/* BASIC INFO */}
    <div className="grid grid-cols-2 gap-4 mb-6">
      <p><b>Department:</b> {employeeProfile.employee.dept}</p>
      <p><b>Designation:</b> {employeeProfile.employee.designation}</p>
      <p><b>Status:</b> {employeeProfile.employee.status}</p>
    </div>

    {/* KPI SECTION */}
    <h4 className="font-bold mb-2">📊 Latest KPI Scores</h4>
    {employeeProfile.kpi ? (
      <ul className="grid grid-cols-2 gap-2 text-sm">
        <li>Productivity: {employeeProfile.kpi.productivity_score}</li>
        <li>Teamwork: {employeeProfile.kpi.teamwork_score}</li>
        <li>Initiative: {employeeProfile.kpi.initiative_score}</li>
        <li>Attendance: {employeeProfile.kpi.attendance_rate}</li>
        <li>Skill Growth: {employeeProfile.kpi.skill_growth_score}</li>
      </ul>
    ) : (
      <p className="text-slate-400">No KPI data available</p>
    )}

    {/* PROJECTS */}
    <h4 className="font-bold mt-6 mb-2">🛠 Projects</h4>
    {employeeProfile.projects.length === 0 ? (
      <p className="text-slate-400">No projects assigned</p>
    ) : (
      employeeProfile.projects.map((p, i) => (
        <p key={i}>
          {p.project_name} — {p.role} (Rating: {p.performance_rating})
        </p>
      ))
    )}

    {/* TRAININGS */}
    <h4 className="font-bold mt-6 mb-2">🎓 Trainings Completed</h4>
    {employeeProfile.trainings.length === 0 ? (
      <p className="text-slate-400">No trainings completed</p>
    ) : (
      employeeProfile.trainings.map((t, i) => (
        <p key={i}>
          {t.course_name} ({t.completion_date})
        </p>
      ))
    )}

  </div>
)}

        {activeTab === 'Top Performers' && (
  <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
    <div className="flex justify-between items-center mb-6">
      <div>
        <h4 className="text-xl font-bold">Top Performers</h4>
        <p className="text-sm text-slate-500">Highest rated employees by AI prediction</p>
      </div>
      
      {/* Quarter Filter Dropdown */}
      <select 
        value={selectedQuarter}
        onChange={(e) => setSelectedQuarter(e.target.value)}
        className="bg-slate-50 border border-slate-200 p-2 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500"
      >
        <option value="2024-Q1">Quarter 1 (Jan - Mar)</option>
        <option value="2024-Q2">Quarter 2 (Apr - Jun)</option>
        <option value="2024-Q3">Quarter 3 (Jul - Sep)</option>
        <option value="2024-Q4">Quarter 4 (Oct - Dec)</option>
      </select>
    </div>

    <table className="w-full text-left">
      <thead>
        <tr className="text-slate-400 text-xs uppercase tracking-wider border-b">
          <th className="pb-4 font-bold">Employee</th>
          <th className="pb-4 font-bold">Department</th>
          <th className="pb-4 font-bold text-right">Predicted Rating</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {topPerformers.map((emp, index) => (
          <tr key={index} className="hover:bg-slate-50 transition">
            <td className="py-4 font-semibold text-slate-700">{emp.name}</td>
            <td className="py-4 text-slate-500">{emp.dept}</td>
            <td className="py-4 text-right">
              <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full font-bold">
                {emp.rating}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    
    {topPerformers.length === 0 && (
      <p className="text-center py-10 text-slate-400 italic">No data available for this quarter.</p>
    )}
  </div>
)}     
{/* Analytics View */}
        {activeTab === 'Analytics' && (
  <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
    <div className="flex justify-between items-center mb-10">
      <div>
        <h4 className="text-xl font-bold text-slate-800">Individual Performance Analysis</h4>
        <p className="text-sm text-slate-500">Actual vs. AI Predicted Ratings(For 2nd Quarter)</p>
      </div>
      
      {/* Dropdown Filter */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">View:</span>
        <select 
          className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
          onChange={(e) => setViewCount(Number(e.target.value))}
          value={viewCount}
        >
          <option value={10}>Top 10</option>
          <option value={20}>Top 20</option>
          <option value={50}>Top 50</option>
          <option value={comparison.length}>All Employees</option>
        </select>
      </div>
    </div>
     
    <div className="h-[500px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart 
          data={comparison.slice(0, viewCount)} 
          margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis 
            dataKey="name" 
            angle={-35} 
            textAnchor="end" 
            interval={0} 
            tick={{ fill: '#64748b', fontSize: 11 }}
            height={80}
          />
          <YAxis domain={[0, 5]} axisLine={false} tickLine={false} />
          <Tooltip 
            cursor={{ fill: '#f8fafc' }}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
          />
          <Legend verticalAlign="top" align="right" height={40}/>
          
          <Bar 
            dataKey="actual_rating" 
            fill="#4f46e5" 
            name="Actual Rating" 
            radius={[4, 4, 0, 0]} 
            barSize={viewCount > 20 ? undefined : 30} // Dynamic width based on density
          />
          <Bar 
            dataKey="predicted_rating" 
            fill="#10b981" 
            name="AI Predicted" 
            radius={[4, 4, 0, 0]} 
            barSize={viewCount > 20 ? undefined : 30} 
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
    <div className="space-y-6">
    <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex justify-between items-center mb-6">
        <h4 className="text-xl font-bold">Employee Sentiment Pulse</h4>
        <select 
          className="bg-slate-50 border p-2 rounded-lg text-sm"
          value={sentimentLimit}
          onChange={(e) => setSentimentLimit(e.target.value)}
        >
          <option value="10">Top 10</option>
          <option value="20">Top 20</option>
          <option value="all">Everyone</option>
        </select>
      </div>

      <div className="h-[500px]">
        <ResponsiveContainer>
          <BarChart data={empSentiment} layout="vertical">
            <XAxis type="number" domain={[0, 1]} hide />
            <YAxis dataKey="name" type="category" width={100} />
            <Tooltip cursor={{fill: '#f1f5f9'}} />
            <Bar 
              dataKey="avg_sentiment" 
              onClick={(data) => handleBarClick(data)} // Click Action
              style={{ cursor: 'pointer' }}
            >
              {empSentiment.map((entry, index) => (
                <Cell key={index} fill={entry.avg_sentiment > 0.6 ? '#10b981' : '#f43f5e'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>

    {/* FEEDBACK MODAL (POPUP) */}
    {/* FEEDBACK MODAL (POPUP) */}
{isModalOpen && (
  <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex justify-center items-center z-50 p-4">
    <div className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden border border-slate-200">
      
      {/* Header */}
      <div className="p-6 border-b flex justify-between items-center bg-slate-50/50">
        <div>
          <h3 className="text-xl font-black text-slate-800 tracking-tight">
            Feedback Pulse
          </h3>
          <p className="text-xs text-indigo-500 font-bold uppercase tracking-wider">
            Employee: {selectedEmpForFeedback}
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(false)} 
          className="h-10 w-10 flex items-center justify-center rounded-full bg-slate-100 hover:bg-rose-100 hover:text-rose-600 transition-colors text-slate-500 text-2xl"
        >
          &times;
        </button>
      </div>

      {/* Feedback List */}
      <div className="p-6 max-h-[50vh] overflow-y-auto space-y-4 bg-white">
        {empComments.length > 0 ? (
          empComments.map((c, i) => (
            <div key={i} className="group p-5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all">
              <div className="flex items-center gap-2 mb-3">
                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                  c.sentiment_score === 1 ? 'bg-emerald-500 text-white' : 
                  c.sentiment_score === 0 ? 'bg-rose-500 text-white' : 'bg-amber-500 text-white'
                }`}>
                  {c.sentiment_score === 1 ? '😊 Positive' : c.sentiment_score === 0 ? '😟 Negative' : '😐 Neutral'}
                </span>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed font-medium italic">
                "{c.feedback_text}"
              </p>
            </div>
          ))
        ) : (
          <div className="text-center py-10">
            <p className="text-slate-400 italic">No feedback records found for this employee.</p>
          </div>
        )}
      </div>

      {/* Footer Action */}
      <div className="p-4 bg-slate-50 border-t flex justify-end">
        <button 
          onClick={() => setIsModalOpen(false)}
          className="px-6 py-2 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-700 transition"
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}
  </div>
<div className="bg-white p-8 rounded-3xl shadow-sm border mt-10">
  <h4 className="text-lg font-bold mb-6">
    Sentiment vs Actual Performance Rating
  </h4>

  <ResponsiveContainer width="100%" height={350}>
    <ScatterChart>
  <CartesianGrid />
  <XAxis 
    dataKey="avg_sentiment" 
    name="Sentiment" 
    domain={[0, 1]} 
  />
  <YAxis 
    dataKey="avg_rating" 
    name="Rating" 
    domain={[0, 5]} 
  />
  
  <Tooltip content={<SentimentTooltip />} />

  <Scatter 
    data={sentimentVsPerf} 
    fill="#10b981" 
  />
</ScatterChart>

  </ResponsiveContainer>
</div>

  </div>
  
)}
{activeTab === 'Anomalies' && (
  <div>
    <h3 className="text-2xl font-bold mb-6">
      🚨 Performance Anomaly Alerts
    </h3>

    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {anomalies.map((a, i) => (
        <div
          key={i}
          className="bg-white p-6 rounded-2xl shadow-sm border hover:shadow-md transition"
        >
          {/* Header */}
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="font-bold text-slate-800">{a.name}</p>
              <p className="text-sm text-slate-500">
                {a.dept} • {a.designation}
              </p>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${severityColor(
                a.severity_level
              )}`}
            >
              {a.severity_level}
            </span>
          </div>

          {/* Period */}
          <p className="text-sm text-slate-500 mb-3">
            Period: <strong>{a.review_period}</strong>
          </p>

          {/* Reasons */}
          <div className="mb-4">
            <p className="font-semibold text-sm mb-1">Reason(s):</p>
            <ul className="list-disc list-inside text-sm text-slate-600">
              {(a.anomaly_reason || '')
                .split(',')
                .map((r, idx) => (
                  <li key={idx}>{r.trim()}</li>
                ))}
            </ul>
          </div>

          {/* KPI Scores */}
          <div className="mb-4">
            <p className="font-semibold text-sm mb-1">KPI Scores:</p>
            <ul className="text-sm space-y-1">
              {a.kpis.map((k, idx) => (
                <li key={idx} className="flex justify-between">
                  <span>{k.name}</span>
                  <span
                    className={`font-bold ${
                      k.value < 3
                        ? 'text-red-600'
                        : k.value > 4.5
                        ? 'text-green-600'
                        : 'text-slate-700'
                    }`}
                  >
                    {k.value.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* HR Action */}
          <div className="bg-slate-50 p-3 rounded-lg text-sm font-semibold">
            🛠 HR Action:
            <span className="ml-1 text-indigo-600">
              {hrAction(a.severity_level)}
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
)}

 </main>
    </div>
  );
};

export default App;  
