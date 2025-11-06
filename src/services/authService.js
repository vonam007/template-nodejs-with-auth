import db from '../models/index';
import crypto from 'crypto';
import bycrypt from 'bcryptjs';
import { generateToken, verifyToken } from '../libs/JWTActions';
import { checkWL, clearWL, createWL } from '../libs/checkWhiteList';
import fs from 'fs';
import nodemailer from 'nodemailer';
import { DateToString, ReplaceVariable, generatePIN } from '../libs/util';

const apiSendingEmailService = async (email, title, content) => {
    let transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL,
            pass: process.env.EMAIL_PASSWORD
        }
    });
    let mailOptions = {
        from: `"${process.env.EMAIL_NAME}" <${process.env.EMAIL}>`,
        to: email,
        subject: title,
        html: content
    };
    try {
        await transporter.sendMail(mailOptions);
        return {
            EM: 'Send email success',
            EC: 0,
            DT: ''
        }
    } catch (error) {
        return {
            EM: 'Send email failed',
            EC: 500,
            DT: ''
        }
    }
}

export const apiLoginService = async (email, password) => {
    try {
        let user = {};
        let user1 = await db.User.findOne({
            where: {
                email: email
            },
            raw: true
        });
        if (user1) {
            user = user1;
        } else {
            let user2 = await db.User.findOne({
                where: {
                    username: email
                },
                raw: true
            });
            if (user2) {
                user = user2;
            }
            else {
                return {
                    EM: 'User not found',
                    EC: 404,
                    DT: ''
                }
            }
        }
        let check = bycrypt.compareSync(password, user.password);
        if (check) {
            let payload = {
                email: user.email,
                role: user.role
            }
            let access_token = generateToken(payload);
            let accountInfo = await db.User.findOne({
                where: {
                    email: user.email
                },
                attributes: {
                    exclude: ['password', 'updatedAt', 'createdAt']
                },
                raw: true
            });

            let teamData = await db.Team.findOne({
                where: {
                    userId: accountInfo.id
                },
                attributes: ['id', 'teamName'],
                raw: true
            });

            if (teamData === null || teamData.teamName === '') {
                let noTeamData = {
                    "id": accountInfo.id,
                    "email": accountInfo.email,
                    "username": accountInfo.username,
                    "role": accountInfo.role,
                    "access_token": access_token,
                    "teamName": 'Not updated yet / admin account',
                    "Participants": []
                }
                await clearWL(accountInfo.email);
                return {
                    EM: 'Login Success',
                    EC: 0,
                    DT: noTeamData
                }

            } else {
                let detailData = await db.Process.findOne({
                    where: {
                        teamId: teamData.id
                    },
                    attributes: ['paidImage', 'isPaid', 'isUpdate', 'isHighSchool', 'trainerName'],
                    raw: true
                });
                let participantData = await db.Participant.findAll({
                    where: {
                        teamId: teamData.id
                    },
                    attributes: ['id', 'fullName', 'citizenId', 'phone', 'birth', 'schoolName'],
                    raw: true
                });
                let participantData2 = participantData.map(participant => {
                    return {
                        ...participant,
                        birth: DateToString(participant.birth)
                    }
                });

                let data = {
                    id: accountInfo.id,
                    email: accountInfo.email,
                    username: accountInfo.username,
                    role: accountInfo.role,
                    access_token: access_token,
                    paidImage: detailData.paidImage,
                    isPaid: detailData.isPaid,
                    isUpdate: detailData.isUpdate,
                    isHighSchool: detailData.isHighSchool,
                    trainerName: detailData.trainerName,
                    teamName: teamData.teamName,
                    Participants: [...participantData2]
                };
                let checkWhiteList = await db.Whitelist.findOne({
                    where: {
                        email: accountInfo.email
                    }
                });
                if (checkWhiteList) {
                    await db.Whitelist.destroy({
                        where: {
                            email: accountInfo.email
                        }
                    });
                }
                // create refresh token
                try {
                    const refreshTokenString = crypto.randomBytes(40).toString('hex');
                    const expires = new Date(Date.now() + (process.env.REFRESH_TOKEN_EXPIRES_DAYS ? Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000));
                    await db.RefreshToken.create({ token: refreshTokenString, userId: accountInfo.id, expires: expires });
                    data.refresh_token = refreshTokenString;
                } catch (err) {
                    // non-fatal: proceed without refresh token
                    console.error('Failed to create refresh token', err);
                }

                return {
                    EM: 'Login Success',
                    EC: 0,
                    DT: data
                }
            }

        }

        else {
            return {
                EM: 'Password is incorrect',
                EC: 400,
                DT: ''
            }
        }
    }
    catch (error) {
        return {
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        }
    }
}

export const apiRegisterService = async (email, password, username) => {
    try {
        let checkUser = await db.User.findOne({
            where: {
                email: email
            }
        });
        if (checkUser) {
            return {
                EM: 'Email already registered',
                EC: -1,
                DT: ''
            }
        } else {
            let checkUser2 = await db.User.findOne({
                where: {
                    username: username
                }
            });
            if (checkUser2) {
                return {
                    EM: 'Username already registered',
                    EC: -1,
                    DT: ''
                }
            }
        }
        let salt = bycrypt.genSaltSync(10);
        let hash = bycrypt.hashSync(password, salt);
        await db.User.create({
            email: email,
            password: hash,
            username: username,
            role: 'USER'
        });
        let user = await db.User.findOne({
            where: {
                email: email
            }
        });

        if (!user) {
            return {
                EM: 'Register Failed',
                EC: 404,
                DT: ''
            }
        }
        await db.Team.create({
            userId: user.id,
            teamName: null
        });
        let team = await db.Team.findOne({
            where: {
                userId: user.id
            },
            raw: true
        });

        await db.Process.create({
            teamId: team.id,
            isUpdate: 0,
            paidImage: null,
            isPaid: 0,
            isHighSchool: null,
            trainerName: null
        });

        let title = 'Register Success';
        let htmlContent = '';
        try {
            htmlContent = fs.readFileSync('src/services/Mail/RegisterTemplate.html', 'utf8');
        } catch (error) {
            return {
                EM: "Something went wrong with email",
                EC: 500,
                DT: ''
            }
        }

        await apiSendingEmailService(email, title, htmlContent)

        return {
            EM: 'Register Success',
            EC: 0,
            DT: ''
        }
    } catch (error) {
        return {
            EM: 'Internal Server Error',
            EC: 500,
            DT: ''
        }
    }
}

export const apiForgotPasswordService = async (email) => {
    let user = await db.User.findOne({
        attributes: ['id'],
        where: {
            email: email
        },
        raw: true
    });
    if (!user) {
        return {
            EM: 'User not found',
            EC: 404,
            DT: ''
        }
    }
    let checkPIN = await db.PIN.findOne({
        where: {
            email: email
        },
        raw: true
    });
    if (checkPIN) {
        await db.PIN.destroy({
            where: {
                email: email
            }
        });
    }

    let PIN = generatePIN(6);

    let token = generateToken({ email: email, role: 'RESET_PASSWORD', PIN: PIN });

    let htmlContent = '';
    try {
        htmlContent = fs.readFileSync('src/services/Mail/ResetMailTemplate.html', 'utf8');
    } catch (error) {
        return {
            EM: "Something went wrong with email",
            EC: 500,
            DT: ''
        }
    }

    let dynamicData = {
        PIN: PIN
    }

    let htmlContentCopy = ReplaceVariable(htmlContent, dynamicData);

    let title = 'Reset Password';
    try {
        await apiSendingEmailService(email, title, htmlContentCopy);
        await db.PIN.create({
            email: email,
            PIN: token
        });
        return {
            EM: 'Send email success',
            EC: 0,
            DT: ''
        }
    } catch (error) {
        return {
            EM: 'Send email failed',
            EC: 500,
            DT: ''
        }
    }


}

export const apiResetPasswordByUserService = async (email, PIN, newPassword) => {

    let checkPIN = await db.PIN.findOne({
        where: {
            email: email
        },
        raw: true
    });
    if (!checkPIN) {
        return {
            EM: 'PIN not found',
            EC: 404,
            DT: ''
        }
    }
    let checkPinToken = verifyToken(`Bearer ${checkPIN.PIN}`);

    if (checkPinToken.EC !== 0 && checkPinToken.EM === 'jwt expired') {
        return {
            EC: -999,
            EM: "Your PIN is expired, please try again!",
            DT: ""
        };
    }

    if (checkPinToken.DT.PIN !== PIN) {
        return {
            EM: 'PIN is incorrect',
            EC: 400,
            DT: ''
        }
    }

    let salt = bycrypt.genSaltSync(10);
    let hash = bycrypt.hashSync(newPassword, salt);
    try {
        await db.User.update({
            password: hash
        }, {
            where: {
                email: email
            }
        });
        await db.PIN.destroy({
            where: {
                email: email
            }
        });
        await createWL(email);
        return {
            EM: 'Reset password success',
            EC: 0,
            DT: ''
        }
    } catch (error) {
        return {
            EM: 'Reset password failed',
            EC: 500,
            DT: ''
        }
    }
}

export const apiRefreshTokenService = async (oldToken) => {
    try {
        if (!oldToken) {
            return { EM: 'Missing token', EC: 400, DT: '' };
        }
        let record = await db.RefreshToken.findOne({ where: { token: oldToken }, raw: true });
        if (!record) {
            return { EM: 'Refresh token not found', EC: 404, DT: '' };
        }
        if (record.revoked) {
            return { EM: 'Refresh token revoked', EC: 403, DT: '' };
        }
        if (new Date(record.expires) < new Date()) {
            return { EM: 'Refresh token expired', EC: 403, DT: '' };
        }

        // generate new access token
        const user = await db.User.findOne({ where: { id: record.userId }, raw: true });
        if (!user) return { EM: 'User not found', EC: 404, DT: '' };
        const access_token = generateToken({ email: user.email, role: user.role });

        // rotate refresh token: revoke old, create new
        const newRefreshToken = crypto.randomBytes(40).toString('hex');
        const expires = new Date(Date.now() + (process.env.REFRESH_TOKEN_EXPIRES_DAYS ? Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000));
        await db.RefreshToken.update({ revoked: true }, { where: { token: oldToken } });
        await db.RefreshToken.create({ token: newRefreshToken, userId: record.userId, expires });

        return { EM: 'Refresh success', EC: 0, DT: { access_token, refresh_token: newRefreshToken } };
    } catch (error) {
        console.error(error);
        return { EM: 'Internal Server Error', EC: 500, DT: '' };
    }
}

export const apiLogoutService = async (refreshToken) => {
    try {
        if (!refreshToken) return { EM: 'Missing token', EC: 400, DT: '' };
        await db.RefreshToken.update({ revoked: true }, { where: { token: refreshToken } });
        return { EM: 'Logout success', EC: 0, DT: '' };
    } catch (error) {
        console.error(error);
        return { EM: 'Internal Server Error', EC: 500, DT: '' };
    }
}
