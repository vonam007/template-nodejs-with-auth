require('dotenv').config();
import express from 'express';
import { testConnection } from './libs/dbConnection';
import configCORS from './libs/configCORS';
import initApiRoutes from './Routes/apiRoutes';
import initAuthRoutes from './Routes/authRoutes';
import applyMiddleware from './auth/authMiddleware';

// Test DB connection

// Initialize application
const app = express();

//config for parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
//check health
app.get('/health', (req, res) => {
    res.status(200).json({ message: 'API is healthy' });
});
// CORS configuration
configCORS(app);
applyMiddleware(app);

//// Initialize routes
// Public API routes
initAuthRoutes(app);

// Private API routes
initApiRoutes(app);

// Handle unknown routes
app.use((req, res, next) => {
    res.status(404).send('Sorry cant find that!');
});

try { 
    testConnection().then(() => {
        console.log('Database connected successfully.')
        const PORT = process.env.PORT || 8080;
        app.listen(PORT, () => {
            console.log('✈ App is running on port: ' + PORT + ' -> http://localhost:' + PORT);
        });
    });
} catch (error) {
    console.log('Failed to connect to the database:', error);
}