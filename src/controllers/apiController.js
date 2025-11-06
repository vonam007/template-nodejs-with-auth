import * as apiService from '../services/apiService.js';

export const apiUpdateInfoController = async (req, res) => {
    try {
        let result = await apiService.apiUpdateInfoService(req.body);
        if (result.EC !== 0) {
            return res.status(200).json({
                EM: result.EM,
                EC: result.EC,
                DT: result.DT
            });
        }
        else {
            return res.status(200).json({
                EM: result.EM,
                EC: result.EC,
                DT: result.DT
            });
        }
    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }

}



export const apiChangePasswordController = async (req, res) => {
    try {
        let result = await apiService.apiChangePasswordService(req.body.email, req.body.password, req.body.newPassword);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });
    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }
}







export const apiGetAllUsersController = async (req, res) => {
    try {
        let [page, limit] = [0, 0];
        if (req.query.page && req.query.limit) {
            page = req.query.page;
            limit = req.query.limit;
        }

        let result = await apiService.apiGetAllUsersService(+page, +limit);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });
    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }
}

export const apiGetUserByIdController = async (req, res) => {
    try {
        let id = req.params.id;
        let result = await apiService.apiGetUserByIdService(id);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });
    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }
}

export const apiDeleteUserController = async (req, res) => {
    try {
        let id = req.params.id;
        let result = await apiService.apiDeleteUserService(+id);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });
    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }
}

export const apiResetPasswordController = async (req, res) => {
    try {
        let id = req.params.id;
        let result = await apiService.apiResetPasswordService(+id);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });
    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }

}


export const apiSearchByEmailController = async (req, res) => {
    try {
        let email = req.body.email;
        let result = await apiService.apiSearchByEmailService(email);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });
    }
    catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }
}

export const apiUpdateUserByAdminController = async (req, res) => {
    try {
        let result = await apiService.apiUpdateUserByAdminService(req.body);
        return res.status(200).json({
            EM: result.EM,
            EC: result.EC,
            DT: result.DT
        });

    } catch (error) {
        return res.status(500).json({
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        });
    }
}






