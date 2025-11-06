import express from 'express';
import * as authController from '../controllers/authController';
const apiRoute = express.Router();



const initAuthRoutes = (app) => {
    //auth routes
    apiRoute.post('/register', authController.apiRegisterController);
    apiRoute.post('/login', authController.apiLoginController);
    apiRoute.post('/refresh-token', authController.apiRefreshTokenController);
    apiRoute.post('/logout', authController.apiLogoutController);

    //forgot password
    apiRoute.post('/forgot-password', authController.apiForgotPasswordController);
    apiRoute.put('/resetPasswordByUser', authController.apiResetPasswordByUserController); //reset password

    app.use('/api/v1', apiRoute);
};

export default initAuthRoutes;