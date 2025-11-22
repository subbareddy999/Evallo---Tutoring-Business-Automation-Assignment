import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';

// Configure Axios
const api = axios.create({ baseURL: 'http://localhost:5000' });
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = token;
    return config;
});

// --- Components ---

const LoginRegister = ({ setAuth }) => {
    const [isRegister, setIsRegister] = useState(false);
    const [formData, setFormData] = useState({ email: '', password: '', orgName: '' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isRegister) {
                await api.post('/register', formData);
                alert('Registered! Please login.');
                setIsRegister(false);
            } else {
                const res = await api.post('/login', formData);
                localStorage.setItem('token', res.data.token);
                setAuth(true);
            }
        } catch (err) {
            alert('Error: ' + (err.response?.data?.error || err.message));
        }
    };

    return (
        <div className="flex justify-center items-center h-screen bg-gray-100">
            <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow-md w-96">
                <h2 className="text-2xl font-bold mb-4">{isRegister ? 'Register Org' : 'Login'}</h2>
                {isRegister && (
                    <input className="w-full p-2 mb-2 border rounded" placeholder="Org Name"
                        onChange={e => setFormData({...formData, orgName: e.target.value})} />
                )}
                <input className="w-full p-2 mb-2 border rounded" placeholder="Email" type="email"
                    onChange={e => setFormData({...formData, email: e.target.value})} />
                <input className="w-full p-2 mb-4 border rounded" placeholder="Password" type="password"
                    onChange={e => setFormData({...formData, password: e.target.value})} />

                <button className="w-full bg-blue-600 text-white p-2 rounded mb-2">
                    {isRegister ? 'Register' : 'Login'}
                </button>
                <p className="text-sm text-center cursor-pointer text-blue-500" onClick={() => setIsRegister(!isRegister)}>
                    {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
                </p>
            </form>
        </div>
    );
};

const Dashboard = ({ setAuth }) => {
    const [employees, setEmployees] = useState([]);
    const [teams, setTeams] = useState([]);
    const [newEmp, setNewEmp] = useState({ name: '', position: '' });
    const [newTeam, setNewTeam] = useState('');
    const [assignData, setAssignData] = useState({ empId: '', teamId: '' });

    const fetchData = async () => {
        const empRes = await api.get('/employees');
        const teamRes = await api.get('/teams');
        setEmployees(empRes.data);
        setTeams(teamRes.data);
    };

    useEffect(() => { fetchData(); }, []);

    const handleAddEmployee = async () => {
        await api.post('/employees', newEmp);
        setNewEmp({ name: '', position: '' });
        fetchData();
    };

    const handleDeleteEmployee = async (id) => {
        await api.delete(`/employees/${id}`);
        fetchData();
    };

    const handleAddTeam = async () => {
        await api.post('/teams', { name: newTeam });
        setNewTeam('');
        fetchData();
    };

    const handleAssign = async () => {
        if(!assignData.empId || !assignData.teamId) return;
        await api.post('/assign', { employeeId: assignData.empId, teamId: assignData.teamId });
        fetchData();
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setAuth(false);
    };

    return (
        <div className="p-8 bg-gray-50 min-h-screen">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-gray-800">HRMS Dashboard</h1>
                <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-2 rounded">Logout</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Employees Section */}
                <div className="bg-white p-6 rounded shadow">
                    <h2 className="text-xl font-semibold mb-4">Employees</h2>
                    <div className="flex gap-2 mb-4">
                        <input className="border p-2 rounded w-full" placeholder="Name" value={newEmp.name} onChange={e => setNewEmp({...newEmp, name: e.target.value})} />
                        <input className="border p-2 rounded w-full" placeholder="Position" value={newEmp.position} onChange={e => setNewEmp({...newEmp, position: e.target.value})} />
                        <button onClick={handleAddEmployee} className="bg-green-600 text-white px-4 rounded">Add</button>
                    </div>
                    <ul>
                        {employees.map(emp => (
                            <li key={emp.id} className="border-b py-2 flex justify-between items-center">
                                <div>
                                    <span className="font-bold">{emp.name}</span> ({emp.position})
                                    <div className="text-xs text-gray-500">
                                        Teams: {emp.Teams && emp.Teams.map(t => t.name).join(', ')}
                                    </div>
                                </div>
                                <button onClick={() => handleDeleteEmployee(emp.id)} className="text-red-500 text-sm">Delete</button>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Teams Section */}
                <div className="bg-white p-6 rounded shadow">
                    <h2 className="text-xl font-semibold mb-4">Teams</h2>
                    <div className="flex gap-2 mb-4">
                        <input className="border p-2 rounded w-full" placeholder="Team Name" value={newTeam} onChange={e => setNewTeam(e.target.value)} />
                        <button onClick={handleAddTeam} className="bg-blue-600 text-white px-4 rounded">Create</button>
                    </div>
                    <ul className="mb-8">
                        {teams.map(team => (
                            <li key={team.id} className="border-b py-2">{team.name}</li>
                        ))}
                    </ul>

                    <h3 className="font-semibold mb-2">Assign to Team</h3>
                    <div className="flex gap-2">
                        <select className="border p-2 rounded w-full" onChange={e => setAssignData({...assignData, empId: e.target.value})}>
                            <option value="">Select Employee</option>
                            {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                        </select>
                        <select className="border p-2 rounded w-full" onChange={e => setAssignData({...assignData, teamId: e.target.value})}>
                            <option value="">Select Team</option>
                            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                        <button onClick={handleAssign} className="bg-purple-600 text-white px-4 rounded">Assign</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Main App ---

function App() {
    const [auth, setAuth] = useState(!!localStorage.getItem('token'));

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={auth ? <Dashboard setAuth={setAuth} /> : <LoginRegister setAuth={setAuth} />} />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
