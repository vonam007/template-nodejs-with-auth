import express from 'express';
import * as controller from '../controllers/apiController';
import { permissionMiddleware } from '../libs/JWTActions';
const apiRoute = express.Router();



const initApiRoutes = (app) => {
    apiRoute.all('*', permissionMiddleware); //all routes

    //user routes
    apiRoute.put('/update-info', controller.apiUpdateInfoController);
    apiRoute.post('/changePassword', controller.apiChangePasswordController);

    //admin routes
    apiRoute.put('/resetPassword/:id', controller.apiResetPasswordController); //reset password
    apiRoute.put('/updateInfo', controller.apiUpdateUserByAdminController); //update user info

    apiRoute.get('/getAllUsers', controller.apiGetAllUsersController); //get all user with pagination
    apiRoute.get('/getUserById/:id', controller.apiGetUserByIdController); //get user by id
    apiRoute.delete('/deleteUser/:id', controller.apiDeleteUserController); //delete user

    //filter routes
    apiRoute.post('/searchByEmail', controller.apiSearchByEmailController); //search user by email

    app.use('/api/v1', apiRoute);
};

export default initApiRoutes;