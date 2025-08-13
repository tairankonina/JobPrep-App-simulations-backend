import { Request, Response } from 'express';
import { expertModel } from '../models/expert';
import { userModel } from '../models/user'; 
import { NotificationModel, validateNotification } from '../models/notification';
import { validateObjectId } from '../utils/validators';


// שליחת הודעה חדשה למשתמש או מומחה
// מקבל גוף בקשה עם הודעה, סוג, מזהה משתמש או מומחה
// מחזיר את ההודעה שנוצרה או שגיאה במידת הצורך
export async function sendNotification(req: Request, res: Response): Promise<void> {
    const { message, type, userId, expertId } = req.body;
    const { error } = validateNotification(req.body);
    if (error) {
        res.status(400).json({ error: error.details });
        return;
    }
    if (!validateObjectId(userId) && !validateObjectId(expertId)) {
        res.status(400).json({ message: 'Invalid user or expert ID format' });
        return;
    }
    try {
        if (userId) {
            const userExists = await userModel.findById(userId);
            if (!userExists) {
                res.status(404).json({ error: `User with ID ${userId} not found` });
                return;
            }
        }
        if (expertId) {
            const expertExists = await expertModel.findById(expertId);
            if (!expertExists) {
                res.status(404).json({ error: `Expert with ID ${expertId} not found` });
                return;
            }
        }
        const newNotification = await NotificationModel.create({ message, type, userId, expertId, read: false, });
        res.status(201).json(newNotification);
    } catch (error) {
        console.error('Error sending notification:', error);
        res.status(500).json({ error: 'Failed to send notification' });
    }
}


// קבלת התראות חדשות (לא נקראו) למשתמש או מומחה לפי מזהה
// מזהה נלקח מפרמטרי ה-URL ומאומת
// מחזיר מערך התראות או שגיאה אם לא נמצאו או בעיה בשרת
export async function getYourNotifications(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid user or expert ID format' });
        return;
    }

    try {
        const userExists = await userModel.findById(id);
        const expertExists = await expertModel.findById(id);
        if (!userExists && !expertExists) {
            res.status(404).json({ message: 'No user or expert found with this ID' });
            return;
        }
        const notifications = await NotificationModel.find({
            read: false,
            $or: [{ userId: id }, { expertId: id }]
        }).select('message type createdAt');

        if (notifications.length === 0) {
            res.status(404).json({ message: 'No new notifications found.' });
            return;
        }
        res.status(200).json(notifications);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}


// סימון הודעה כנקראה לפי מזהה הודעה
// מזהה ההודעה נלקח מפרמטרי ה-URL ומאומת
// מחזיר אישור או שגיאה אם ההודעה לא נמצאה או בעיה בשרת
export async function markNotificationAsRead(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid notification ID format' });
        return;
    }
    try {
        const notification = await NotificationModel.findById(id);
        if (!notification) {
            res.status(404).json({ message: 'Notification not found' });
            return;
        }
        notification.read = true;
        await notification.save();
        res.status(200).json({ message: 'Notification marked as read' });
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}