import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import _ from "lodash";
import { OAuth2Client } from "google-auth-library";
import { userModel } from "../models/user";
import { generateTokenForExpert, generateTokenForUser } from "../utils/generateToken";
import { handleError } from "../utils/handleError";
import { validateEmail, validatePassword, validatePhoneNumber } from "../utils/validators";
import { expertModel } from "../models/expert";




const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

//התחברות
export const login = async (req: Request, res: Response): Promise<Response> => {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
        return handleError(res, 400, "Missing Details", "Email, password and role are required");
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return handleError(res, 400, "Invalid Email", "Please enter a valid email");
    }

    try {
        let userOrExpert: any = null;
        if (role === 'user'|| role === 'admin') {
            userOrExpert = await userModel.findOneAndUpdate({ email }, { activity: true }, { new: true });
            if (!userOrExpert) {
                return handleError(res, 404, "User Not Found", "No user found with that email and role");
            }
            if (!userOrExpert.password_hash) {
                return handleError(res, 500, "Server Error", "Password hash is missing");
            }
            const isMatch = await bcrypt.compare(password, userOrExpert.password_hash);
            if (!isMatch) {
                return handleError(res, 401, "Incorrect Password", "Invalid login credentials");
            }
        } else if (role === 'expert') {
            userOrExpert = await expertModel.findOneAndUpdate({ email }, { activity: true }, { new: true });
            if (!userOrExpert) {
                return handleError(res, 404, "User Not Found", "No expert found with that email and role");
            }
            if (!userOrExpert.password) {
                return handleError(res, 500, "Server Error", "Password is missing");
            }
            const isMatch = await bcrypt.compare(password, userOrExpert.password);
            if (!isMatch) {
                return handleError(res, 401, "Incorrect Password", "Invalid login credentials");
            }
        } else {
            return handleError(res, 400, "Invalid Role", "Role must be either 'user' or 'expert'");
        }

        const dataToSend = _.omit(userOrExpert.toObject(), ["password_hash", "password"]);

        let token: string;
        if (role === 'user'|| role === 'admin') {
            token = generateTokenForUser(dataToSend);
            res.setHeader("Authorization", `Bearer ${ token }`);
            return res.status(200).json({ user: dataToSend, token });
        } else {
            token = generateTokenForExpert(dataToSend);
            res.setHeader("Authorization", `Bearer ${ token }`);
            return res.status(200).json({ expert: dataToSend, token });
        }

    } catch (err) {
        return handleError(res, 500, "Server Error", (err as Error).message);
    }
};

//הרשמה
export const register = async (req: Request, res: Response): Promise<Response> => {
    const { userName, email, password, phone, phone_number } = req.body;

    if (!userName || !email || !password || !phone || !phone_number) {
        return handleError(res, 400, "Missing Details", "UserName, email, password, phone, and phone_number are required");
    }

    if (!validateEmail(email)) {
        return handleError(res, 400, "Invalid Email", "Please enter a valid email");
    }

    if (!validatePassword(password)) {
        return handleError(res, 400, "Weak Password", "Password must be 7-15 characters long and include letters and numbers");
    }

    if (!validatePhoneNumber(phone_number)) {
        return handleError(res, 400, "Invalid Phone", "Please enter a valid phone number");
    }

    try {
        const existingUser = await userModel.findOne({ email });
        if (existingUser) {
            return handleError(res, 400, "User Exists", "A user with this email already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const newUser = new userModel({
            userName,
            email,
            password_hash: hashedPassword,
            phone,
            phone_number,
            activity: true 
        });

        const userData = _.omit(newUser.toObject(), ["password_hash"]);
        const token = generateTokenForUser(userData);


        await newUser.save();

        res.setHeader("Authorization",` Bearer ${ token }`);
        return res.status(201).json({ user: userData, token });
    } catch (err) {
        return handleError(res, 500, "Server Error", (err as Error).message);
    }
};

//התחברות אוטמטית עם גוגל
export const oauthLogin = async (req: Request, res: Response): Promise<Response> => {
    const { credential, role } = req.body;

    console.log('oauthLogin called with role:', role);
    if (!credential || !role) {
        console.log('Missing credential or role:', { credential, role });
        return handleError(res, 400, "Missing OAuth credential or role", "OAuth credential and role are required");
    }

    try {
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID!,
        });

        const payload = ticket.getPayload();
        console.log('Google payload:', payload);
        if (!payload?.email || !payload?.name) {
            console.log('Invalid Google payload:', payload);
            return handleError(res, 400, "Invalid Data", "Missing email or name from Google");
        }

        let userOrExpert: any = null;
        let isNewExpert = false;
        if (role === 'user' || role === 'admin') {
            userOrExpert = await userModel.findOneAndUpdate({ email: payload.email }, { activity: true }, { new: true });
            if (!userOrExpert) {
                const randomPassword = Math.random().toString(36).slice(-8) + Date.now();
                const hashedPassword = await bcrypt.hash(randomPassword, 12);
                userOrExpert = new userModel({
                    userName: payload.name,
                    email: payload.email,
                    password_hash: hashedPassword,
                    role: role,
                    activity: true
                });
                await userOrExpert.save();
                console.log('New user/admin created:', userOrExpert);
            }
            const dataToSend = _.omit(userOrExpert.toObject(), ["password_hash"]);
            const token = generateTokenForUser(dataToSend);
            console.log('Returning user/admin data and token');
            res.setHeader("Authorization", `Bearer ${ token }`);
            return res.status(201).json({ user: dataToSend, token });
        } else if (role === 'expert') {
            userOrExpert = await expertModel.findOneAndUpdate({ email: payload.email }, { activity: true }, { new: true });
            if (!userOrExpert) {
                isNewExpert = true;
                const randomPassword = Math.random().toString(36).slice(-8) + Date.now();
                const hashedPassword = await bcrypt.hash(randomPassword, 12);
                const [firstName, ...lastNameArr] = payload.name.split(' ');
                const lastName = lastNameArr.join(' ') || '';
                userOrExpert = new expertModel({
                    firstName: firstName,
                    lastName: lastName,
                    email: payload.email,
                    password: hashedPassword,
                    activity: true,
                    professionalFields: [],
                    availability: [],
                    yearsOfExperience: 0,
                    documentsUsageApproved: false
                });
                await userOrExpert.save();
                console.log('New expert created:', userOrExpert);
            }
            const dataToSend = _.omit(userOrExpert.toObject(), ["password"]);
            const token = generateTokenForExpert(dataToSend);
            console.log('Returning expert data and token');
            if (isNewExpert) {
                return res.status(206).json({
                    expert: dataToSend,
                    token,
                    requiresCompletion: true,
                    message: 'Please complete your expert profile.'
                });
            }
            res.setHeader("Authorization", `Bearer ${ token }`);
            return res.status(201).json({ expert: dataToSend, token });
        } else {
            console.log('Invalid role:', role);
            return handleError(res, 400, "Invalid Role", "Role must be either 'user', 'admin' or 'expert'");
        }
    } catch (e) {
        console.log('OAuth error:', e);
        return res.status(400).json({ title: "OAuth Failed", message: "Could not authenticate with Google" });
    }
};
