const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { sequelize, User, Organization, Employee, Team, AuditLog } = require('./models');

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = 'hrms_super_secret_key';

const logAction = async (userId, action, message) => {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] User '${userId}' ${message}`;
    await AuditLog.create({ userId, action, details: logEntry });
    console.log(logEntry);
};

const authMiddleware = async (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(403).json({ error: 'No token provided' });

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Invalid token' });
    }
};

app.post('/register', async (req, res) => {
    try {
        const { orgName, email, password } = req.body;
        const org = await Organization.create({ name: orgName });
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ email, password: hashedPassword, OrganizationId: org.id });
        res.json({ message: 'Organization registered' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, orgId: user.OrganizationId }, SECRET_KEY);

    await logAction(user.id, 'LOGIN', 'logged in.');
    res.json({ token, user: { id: user.id, email: user.email } });
});

app.get('/employees', authMiddleware, async (req, res) => {
    const employees = await Employee.findAll({
        where: { OrganizationId: req.user.orgId },
        include: Team
    });
    res.json(employees);
});

app.post('/employees', authMiddleware, async (req, res) => {
    const { name, position } = req.body;
    const emp = await Employee.create({ name, position, OrganizationId: req.user.orgId });
    await logAction(req.user.id, 'CREATE_EMPLOYEE', `added a new employee with ID ${emp.id}.`);
    res.json(emp);
});

app.put('/employees/:id', authMiddleware, async (req, res) => {
    const { name, position } = req.body;
    await Employee.update({ name, position }, { where: { id: req.params.id } });
    await logAction(req.user.id, 'UPDATE_EMPLOYEE', `updated employee ${req.params.id}.`);
    res.json({ success: true });
});

app.delete('/employees/:id', authMiddleware, async (req, res) => {
    await Employee.destroy({ where: { id: req.params.id } });
    await logAction(req.user.id, 'DELETE_EMPLOYEE', `deleted employee ${req.params.id}.`);
    res.json({ success: true });
});

app.get('/teams', authMiddleware, async (req, res) => {
    const teams = await Team.findAll({ where: { OrganizationId: req.user.orgId } });
    res.json(teams);
});

app.post('/teams', authMiddleware, async (req, res) => {
    const { name } = req.body;
    const team = await Team.create({ name, OrganizationId: req.user.orgId });
    await logAction(req.user.id, 'CREATE_TEAM', `created team with ID ${team.id}.`);
    res.json(team);
});

app.post('/assign', authMiddleware, async (req, res) => {
    const { employeeId, teamId } = req.body;

    const employee = await Employee.findByPk(employeeId);
    const team = await Team.findByPk(teamId);

    if (!employee || !team) return res.status(404).json({ error: 'Not found' });

    await employee.addTeam(team);

    await logAction(req.user.id, 'ASSIGN_TEAM', `assigned employee ${employeeId} to team ${teamId}.`);
    res.json({ message: 'Assigned' });
});

sequelize.sync({ force: false }).then(() => {
    console.log('Database connected & synced');
    app.listen(5000, () => console.log('Server running on port 5000'));
});
