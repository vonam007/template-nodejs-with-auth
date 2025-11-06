import express from 'express';
import { permissionMiddleware } from '../libs/JWTActions';
const apiRoute = express.Router();

const applyMiddleware = (app) => {
    apiRoute.all('*', permissionMiddleware); //all routes
    app.use('/api/v1', apiRoute);
}

export default applyMiddleware;