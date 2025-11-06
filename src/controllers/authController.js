import * as authService from "../services/authService.js";

export const apiLoginController = async (req, res) => {
    try {
        let result = await authService.apiLoginService(req.body.email, req.body.password);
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

export const apiRegisterController = async (req, res) => {
    try {
        let result = await authService.apiRegisterService(req.body.email, req.body.password, req.body.username);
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


export const apiForgotPasswordController = async (req, res) => {
    try {
        let email = req.body.email;
        let result = await authService.apiForgotPasswordService(email);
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
export const apiResetPasswordByUserController = async (req, res) => {
    try {
        let email = req.body.email;
        let password = req.body.newPassword;
        let pin = req.body.pin;
        let result = await authService.apiResetPasswordByUserService(email, pin, password);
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

export const apiRefreshTokenController = async (req, res) => {
    try {
        const refreshToken = req.body.refreshToken || req.headers['x-refresh-token'];
        let result = await authService.apiRefreshTokenService(refreshToken);
        return res.status(200).json({ EM: result.EM, EC: result.EC, DT: result.DT });
    } catch (error) {
        return res.status(500).json({ EM: 'Internal Server Error', EC: 500, DT: '' });
    }
}

export const apiLogoutController = async (req, res) => {
    try {
        const refreshToken = req.body.refreshToken || req.headers['x-refresh-token'];
        let result = await authService.apiLogoutService(refreshToken);
        return res.status(200).json({ EM: result.EM, EC: result.EC, DT: result.DT });
    } catch (error) {
        return res.status(500).json({ EM: 'Internal Server Error', EC: 500, DT: '' });
    }
}
