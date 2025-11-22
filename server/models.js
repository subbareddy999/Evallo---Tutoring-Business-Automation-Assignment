const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: path.join(__dirname, 'database.sqlite'),
    logging: false
});

const Organization = sequelize.define('Organization', {
    name: { type: DataTypes.STRING, allowNull: false }
});

const User = sequelize.define('User', {
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false }
});

const Employee = sequelize.define('Employee', {
    name: { type: DataTypes.STRING, allowNull: false },
    position: { type: DataTypes.STRING, allowNull: false }
});

const Team = sequelize.define('Team', {
    name: { type: DataTypes.STRING, allowNull: false }
});

const AuditLog = sequelize.define('AuditLog', {
    action: { type: DataTypes.STRING },
    details: { type: DataTypes.TEXT },
    userId: { type: DataTypes.INTEGER }
});

User.belongsTo(Organization);
Organization.hasMany(User);

Employee.belongsTo(Organization);
Team.belongsTo(Organization);

Employee.belongsToMany(Team, { through: 'EmployeeTeams' });
Team.belongsToMany(Employee, { through: 'EmployeeTeams' });

module.exports = { sequelize, Organization, User, Employee, Team, AuditLog };
