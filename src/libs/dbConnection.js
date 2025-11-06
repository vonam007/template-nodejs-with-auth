import { Sequelize } from "sequelize";
require('dotenv').config();

const sequelize = new Sequelize(process.env.DB_DATABASE || 'ucpc_register', process.env.DB_USER || 'root', process.env.DB_PASSWORD || 'restful_db', {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: process.env.DB_DIALECT || 'postgres'/* one of 'mysql' | 'postgres' | 'sqlite' | 'mariadb' | 'mssql' | 'db2' | 'snowflake' | 'oracle' */
});

export const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log('Connection has been established successfully.');
    } catch (error) {
        console.error('Unable to connect to the database:', error);
    }
}