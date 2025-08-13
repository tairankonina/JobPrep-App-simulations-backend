
import { Request, Response } from 'express';
import { logModel, validateLog } from '../models/log';
import { findEntityById } from '../utils/entity';
import { simulationModel } from '../models/simulation';
import bcrypt from 'bcrypt';
import {  validatePassword } from '../utils/validators';
import { userModel } from '../models/user';
import { generatePasswordToken } from '../utils/generateToken';
import { sendPasswordResetToken } from '../services/emailService';
import jwt from "jsonwebtoken";
import { expertModel } from '../models/expert';



/**
 * מחיקת משתמש או מומחה לפי מזהה.
 * הפעולה דורשת אימות סיסמא.
 * @param req.params.id מזהה המשתמש/מומחה.
 * @param req.body.password סיסמא לאימות.
 * @returns Promise<void>
 */
export async function deleteUserOrExpert(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { password } = req.body;

    try {
        const result = await findEntityById(id);
        if (!result?.entity) {
            res.status(404).json({ message: 'No user or expert found with that ID' });
            return;
        }
        const { entity, entityType } = result;
        const hashedPassword = entityType === 'user' ? entity.password_hash : entity.password;
        const passwordMatches = await bcrypt.compare(password, hashedPassword);
        if (!passwordMatches) {
            res.status(401).json({ message: 'Incorrect password' });
            return;
        }
        const details = entityType === 'user' ? `Full Name: ${entity.userName}, Email: ${entity.email}` : `First Name: ${entity.firstName}, Last Name: ${entity.lastName}, Email: ${entity.email}`;
        const logData = { action: `delete_${entityType}`, entityId: entity._id.toString(), entityType, details, };
        const { error } = validateLog(logData);
        if (error) {
            res.status(400).json({ message: 'Invalid log data', details: error.details.map(e => e.message), });
            return;
        }
        if (entityType === 'expert') {
            await simulationModel.deleteMany({ expertId: entity._id });
        }
        await entity.deleteOne();
        await logModel.create(logData);
        res.json({ message: `${entityType} deleted and logged.` });
    } catch (err: any) {
        res.status(500).json({ message: 'Error deleting entity', error: err.message });
    }
}


/**
 * יצירת ושליחת טוקן לאיפוס סיסמא למייל.
 * @param req.body.email כתובת המייל של המשתמש או המומחה.
 * @returns Promise<void>
 */
export async function requestPasswordReset(req: Request, res: Response): Promise<void> {
    const { email } = req.body;

    if (!email) {
        res.status(400).json({ message: 'Email is required' });
        return;
    }

    try {
        const user = await userModel.findOne({ email });
        const expert = await expertModel.findOne({ email });

        if (!user && !expert) {
            res.status(404).json({ message: 'No account found with this email' });
            return;
        }


        if (user && expert) {
            res.status(400).json({ message: 'Email is associated with multiple accounts' });
            return;
        }

        const entity = user || expert;
        const resetToken = generatePasswordToken(entity);
        await sendPasswordResetToken(entity, email, resetToken);
        res.status(200).json({ message: 'Password reset token sent successfully', resetToken });
    } catch (error) {
        res.status(500).json({ message: 'Error requesting password reset' });
    }
}




/**
 * איפוס סיסמא למשתמש/מומחה באמצעות טוקן.
 * @param req.body.password הסיסמא החדשה.
 * @param req.query.token הטוקן שנשלח למייל.
 * @returns Promise<void>
 */
export async function postPasswordByToken(req: Request, res: Response): Promise<void> {
    const { password } = req.body;
    const token = req.query.token as string;

    if (!token) {
        res.status(400).json({ message: 'Missing token in query' });
        return;
    }

    try {
        const decoded = jwt.verify(token, process.env.SECRET_KEY as string) as { userId: string };
        const result = await findEntityById(decoded.userId);
        if (!result?.entity) {
            res.status(404).json({ message: 'User or expert not found' });
            return;
        }
        const { entity, entityType } = result;
        if (!validatePassword(password)) {
            res.status(400).json({
                message: 'Password must be at least 8 characters long and contain letters and numbers',
            });
            return;
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        if (entityType === 'user') {
            entity.password_hash = hashedPassword;
        } else {
            entity.password = hashedPassword;
        }
        await entity.save();
        res.status(200).json({ message: 'Password has been successfully reset' });
    } catch (error) {
        console.error('Error in password reset:', error);
        res.status(500).json({ message: 'Error resetting password' });
    }
}
