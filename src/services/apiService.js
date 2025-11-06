import db from '../models/index';
import bycrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { generateToken, verifyToken } from '../libs/JWTActions';
import { checkWL, clearWL, createWL } from '../libs/checkWhiteList';
import _ from 'lodash';
import { DateToString } from '../libs/util';
const fs = require('fs');

export const apiUpdateInfoService = async (data) => {
    /**
     * data = {
     *    userId: '',
     *    teamName: '',
     *    paidImage: '',
     *    isHighSchool: '',
     *    trainerName: '',
     *    Participants: [
     *       {
     *          fullName: '',
     *          citizenId: '',
     *          phone: '',   
     *          birth: '', //dd/mm/yyyy
     *          schoolName: ''
     *       }
     *    ]
     * }
     */
    const toDate = (date) => {
        const [day, month, year] = date.split("/").map(Number);
        return new Date(year, month - 1, day);
    }
    let isUpdate = await db.User.findOne({
        where: {
            id: data.userId
        },
        attributes: [],
        raw: true,
        include: [
            {
                model: db.Team,
                attributes: [],
                include: [
                    {
                        model: db.Process,
                        attributes: ['isUpdate'],
                        raw: true
                    }
                ]
            }
        ]
    });
    if (isUpdate['Team.Process.isUpdate'] !== null && isUpdate['Team.Process.isUpdate'] !== 0) {
        return {
            EM: 'User can update info only once',
            EC: 404,
            DT: ''
        }
    }
    if (!data.teamName || data.teamName === '' || !data.Participants || data?.Participants?.length < 3) {
        return {
            EM: 'Missing data to update',
            EC: 400,
            DT: ''
        }
    }

    let team = await db.Team.findOne({
        where: {
            userId: data.userId
        },
        raw: true
    });
    if (!team) {
        await db.Team.create({
            userId: data.userId,
            teamName: data.teamName
        });
        await db.Process.create({
            teamId: team.id,
            paidImage: data.paidImage ? data.paidImage : null,
            isPaid: 0,
            isHighSchool: data.isHighSchool === 'true' ? 1 : 0,
            trainerName: data.trainerName ? data.trainerName : null
        });

    }
    else {
        await db.Team.update({
            teamName: data.teamName
        }, {
            where: {
                userId: data.userId
            }
        });
        await db.Process.update({
            paidImage: data.paidImage ? data.paidImage : null,
            isHighSchool: data.isHighSchool === 'true' ? 1 : 0,
            trainerName: data.trainerName ? data.trainerName : null
        }, {
            where: {
                teamId: team.id
            }
        });
    }
    try {
        for (let i = 0; i < data.Participants.length; i++) {
            let participant = data.Participants[i];
            await db.Participant.create({
                teamId: team.id,
                fullName: participant.fullName || null,
                citizenId: participant.citizenId || null,
                phone: participant.phone || null,
                birth: participant.birth ? toDate(participant.birth) : new Date(),
                schoolName: participant.schoolName || null
            });
        }
        await db.Process.update({
            isUpdate: 1
        }, {
            where: {
                teamId: team.id
            }
        });
    } catch (error) {
        return {
            EM: "Something went wrong, please try again",
            EC: 404,
            DT: ''
        }

    }
    try {
        let accountInfoTemp = await db.User.findOne({
            where: {
                id: data.userId
            },
            attributes: {
                exclude: ['password', 'updatedAt', 'createdAt']
            },
            raw: true
        });
        //console.log('check account: ', accountInfoTemp);
        let teamDataTemp = await db.Team.findOne({
            where: {
                userId: data.userId
            },
            attributes: ['id', 'teamName'],
            raw: true
        });
        //console.log('check team: ', teamDataTemp);
        let detailDataTemp = await db.Process.findOne({
            where: {
                teamId: team.id
            },
            attributes: ['paidImage', 'isPaid', 'isUpdate', 'isHighSchool', 'trainerName'],
            raw: true
        });
        //console.log('check detail: ', detailDataTemp);
        let participantDataTemp = await db.Participant.findAll({
            where: {
                teamId: team.id
            },
            attributes: ['id', 'fullName', 'citizenId', 'phone', 'birth', 'schoolName'],
            raw: true
        });
        let participantDataTemp2 = participantDataTemp.map(participant => {
            return {
                ...participant,
                birth: DateToString(participant.birth)
            }
        });
        //console.log('check parti: ', participantDataTemp);
        let dataTemp = {
            id: accountInfoTemp.id,
            email: accountInfoTemp.email,
            username: accountInfoTemp.username,
            role: accountInfoTemp.role,
            paidImage: detailDataTemp.paidImage,
            access_token: generateToken({ email: accountInfoTemp.email, role: accountInfoTemp.role }),
            isPaid: detailDataTemp.isPaid,
            isUpdate: detailDataTemp.isUpdate,
            isHighSchool: detailDataTemp.isHighSchool,
            trainerName: detailDataTemp.trainerName,
            teamName: teamDataTemp.teamName,
            Participants: [...participantDataTemp2]
        };
        return {
            EM: 'Update Success',
            EC: 0,
            DT: dataTemp
        }
    } catch (error) {
        return {
            EM: 'some thing went wrong',
            EC: 500,
            DT: ''
        }
    }
}

export const apiChangePasswordService = async (email, password, newPassword) => {

    let user = await db.User.findOne({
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
    let check = bycrypt.compareSync(password, user.password);
    if (!check) {
        return {
            EM: 'Password is incorrect',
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
        return {
            EM: 'Change password success',
            EC: 0,
            DT: ''
        }
    } catch (error) {
        return {
            EM: 'Change password failed',
            EC: 500,
            DT: ''
        }
    }

}

export const apiGetAllUsersService = async (page, limit) => {
    let users = {};
    if (limit === 0 || page === 0) {
        users = await db.User.findAndCountAll({
            attributes: ['id', 'email', 'username', 'role'],
            include: [
                {
                    model: db.Team,
                    attributes: ['teamName'],
                }
            ],
            raw: true
        });

    } else {
        let offset = (page - 1) * limit;
        users = await db.User.findAndCountAll({
            attributes: ['id', 'email', 'username', 'role'],
            include: [
                {
                    model: db.Team,
                    attributes: ['teamName'],
                }
            ],
            offset: offset,
            limit: limit,
            raw: true
        });
    }

    if (!users) {
        return {
            EM: 'There is no user registered',
            EC: 404,
            DT: ''
        }
    }
    let data = users.rows.map(user => {
        return {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            teamName: user['Team.teamName'] || 'Not updated yet / admin account'
        }
    });

    return {
        EM: 'Get users success',
        EC: 0,
        DT: {
            count: users.count,
            rows: data
        }
    }

}

export const apiGetUserByIdService = async (id) => {
    let user = await db.User.findOne({
        where: {
            id: id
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
    let accountInfo = await db.User.findOne({
        where: {
            id: user.id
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

    if (teamData === null) {
        let noTeamData = {
            "id": accountInfo.id,
            "email": accountInfo.email,
            "username": accountInfo.username,
            "role": accountInfo.role,
            "teamName": 'Not updated yet / admin account',
            "Participants": []
        }
        return {
            EM: 'Get user by id success',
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
            paidImage: detailData.paidImage,
            isPaid: detailData.isPaid,
            isUpdate: detailData.isUpdate,
            isHighSchool: detailData.isHighSchool,
            trainerName: detailData.trainerName,
            teamName: teamData.teamName,
            Participants: [...participantData2]
        };

        return {
            EM: 'Get user by id success',
            EC: 0,
            DT: data
        }
    }
}

export const apiDeleteUserService = async (id) => {
    if (id === 1) {
        return {
            EM: 'Cannot delete admin account',
            EC: 400,
            DT: ''
        }
    }
    try {
        let user = await db.User.findOne({
            where: {
                id: id
            }
        });
        if (!user) {
            return {
                EM: 'User not found',
                EC: 404,
                DT: ''
            }
        }
        let team = await db.Team.findOne({
            where: {
                userId: id
            }
        });
        let teamId = team.id;
        await db.User.destroy({ where: { id: id } });
        await db.Team.destroy({ where: { userId: id } });
        await db.Process.destroy({ where: { teamId: teamId } });
        await db.Participant.destroy({ where: { teamId: teamId } });
        await db.Request.destroy({ where: { teamId: teamId } });

        let [teamData, detailData, participantData, ProcessData, requestData] = await Promise.all([
            db.Team.findOne({ where: { userId: id } }),
            db.Process.findOne({ where: { teamId: teamId } }),
            db.Participant.findAll({ where: { teamId: teamId } }),
            db.Request.findAll({ where: { teamId: teamId } }),
            db.Request.findAll({ where: { teamId: teamId } })
        ]);
        if (teamData || detailData || participantData.length || ProcessData.length || requestData.length) {
            return {
                EM: 'Delete user failed, there are still some data left',
                EC: 500,
                DT: ''
            }
        }
        return {
            EM: 'Delete user success',
            EC: 0,
            DT: ''
        }
    } catch (error) {
        return {
            EM: 'Delete user failed',
            EC: 500,
            DT: ''
        }
    }
}

export const apiResetPasswordService = async (id) => {

    let user = await db.User.findOne({
        where: {
            id: id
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
    let salt = bycrypt.genSaltSync(10);
    let hash = bycrypt.hashSync('123456', salt);
    try {
        await db.User.update({
            password: hash
        }, {
            where: {
                id: id
            }
        });
        await createWL(user.email);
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

export const apiSearchByEmailService = async (email) => {
    if (!email) {
        return {
            EM: 'Missing email',
            EC: 400,
            DT: ''
        }
    }
    let user = await db.User.findAndCountAll({
        where: {
            email: email
        },
        include: [
            {
                model: db.Team,
                attributes: ['teamName'],
            }
        ],
        attributes: {
            exclude: ['password', 'updatedAt', 'createdAt']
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
    let listUser = user.rows.map(user => {
        return {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            teamName: user['Team.teamName'] || 'Not updated yet / admin account'
        }
    });

    return {
        EM: 'Search user by email success',
        EC: 0,
        DT: {
            count: user.count,
            rows: listUser
        }
    }
}

export const apiUpdateUserByAdminService = async (data) => {
    /**
     * data = {
     *    userId: '',
     *    teamName: '',
     *    paidImage: '',
     *    isHighSchool: '',
     *    trainerName: '',
     *    Participants: [
     *       {
     *          fullName: '',
     *          citizenId: '',
     *          phone: '',   
     *          birth: '', //dd/mm/yyyy
     *          schoolName: ''
     *       }
     *    ]
     * }
     */
    const toDate = (date) => {
        const [day, month, year] = date.split("/").map(Number);
        return new Date(year, month - 1, day);
    }
    let user = await db.User.findOne({ where: { id: data.userId }, raw: true });

    if (!user) {
        return {
            EM: 'User not found',
            EC: 404,
            DT: ''
        }
    }
    await db.User.update({ email: data.email, username: data.username }, { where: { id: data.userId } });

    let team = await db.Team.findOne({ where: { userId: data.userId } });

    if (!team) {
        await db.Team.create({ userId: data.userId, teamName: data.teamName });
    }
    else {
        await db.Team.update({ teamName: data.teamName }, { where: { userId: data.userId } });
    }
    let participants = await db.Participant.findAll({ where: { teamId: team.id } });

    if (!participants.length) {
        for (let i = 0; i < data.Participants.length; i++) {
            let participant = data.Participants[i];
            await db.Participant.create({
                teamId: team.id,
                fullName: participant.fullName || null,
                citizenId: participant.citizenId || null,
                phone: participant.phone || null,
                birth: participant.birth ? toDate(participant.birth) : new Date(),
                schoolName: participant.schoolName || null
            });
        }
    }
    else {
        for (let i = 0; i < data.Participants.length; i++) {
            let participant = data.Participants[i];
            await db.Participant.update({
                fullName: participant.fullName || null,
                citizenId: participant.citizenId || null,
                phone: participant.phone || null,
                birth: participant.birth ? toDate(participant.birth) : new Date(),
                schoolName: participant.schoolName || null
            }, {
                where: { teamId: team.id }
            });
        }
    }
    let detail = await db.Process.findOne({ where: { teamId: team.id } });

    if (!detail) {
        await db.Process.create({
            teamId: team.id,
            paidImage: data.paidImage ? data.paidImage : null,
            isPaid: 0,
            isHighSchool: data.isHighSchool === 'true' ? 1 : 0,
            trainerName: data.trainerName ? data.trainerName : null
        });
    } else {
        await db.Process.update({
            paidImage: data.paidImage ? data.paidImage : null,
            isHighSchool: data.isHighSchool === 'true' ? 1 : 0,
            trainerName: data.trainerName ? data.trainerName : null
        }, {
            where: { teamId: team.id }
        });
    }

    return {
        EM: 'Update user by admin success',
        EC: 0,
        DT: ''
    }
}