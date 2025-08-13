
import { Request, Response, NextFunction } from 'express';
import { ComplaintModel } from '../models/complaint';

/**
 * יצירת תלונה חדשה על מומחה או משתמש
 * @param req.body כולל שם המדווח, אימייל, תיאור, סוג בעיה, מזהה מומחה (expertId) או נגד מי (againstUser), יוצר, וקבצים (תמונות)
 * @param res מחזיר את התלונה החדשה או שגיאה
 */
export const createComplaint = async (req: Request, res: Response, next: NextFunction) => {
  try {

    console.log('Incoming complaint data:', {
  body: req.body,
  files: req.files
});
    const {
      reporterName,
      reporterEmail,
      description,
      issueType,
      expertId,
      simulationId , 
againstUser,createdBy} = req.body;

    // בדיקת שדות חובה
    if (!reporterName || !reporterEmail || !description || !issueType || !createdBy || !simulationId) {
      return res.status(400).json({ message: 'חסרים שדות חובה בדיווח התלונה' });
    }

    // קבלת קבצים
    const images = Array.isArray(req.files) ? req.files.map((file: any) => file.path) : [];

    // שמירה של expertId או againstUser
    const complaint = new ComplaintModel({
      reporterName,
      reporterEmail,
      description,
      issueType,
      againstUser: expertId || againstUser || null,
      createdBy,
      images,
       simulationId,
    });

    await complaint.save();
    console.log('Complaint created and saved:', complaint);


    res.status(201).json({ message: 'Complaint submitted successfully', complaint });
  } catch (error) {
    next(error);
  }
};

/**
 * הוספת הודעה (תגובה) לתלונה קיימת
 * @param req.params.complaintId מזהה תלונה, req.body כולל תוכן ומזהה שולח
 * @param res מחזיר את התלונה לאחר העדכון או שגיאה אם לא נמצאה
 */
export const addMessageToComplaint = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { complaintId } = req.params;
    const { content, senderId } = req.body;

    const complaint = await ComplaintModel.findById(complaintId);
    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

    // ודא שמערך ההודעות קיים (למניעת שגיאות טיפוס)
    if (!Array.isArray(complaint.messages)) {
      complaint.messages = [];
    }
    complaint.messages.push({ content, senderId });
    await complaint.save();

    res.status(200).json({ message: 'Message added', complaint });
  } catch (error) {
    next(error);
  }
};

/**
 * עדכון סטטוס של תלונה קיימת (פתוחה/בטיפול/סגורה)
 * @param req.params.complaintId מזהה תלונה, req.body.status סטטוס חדש
 * @param res מחזיר את התלונה לאחר העדכון או שגיאה אם לא נמצאה
 */
export const updateComplaintStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { complaintId } = req.params;
    const { status } = req.body;

    const complaint = await ComplaintModel.findByIdAndUpdate(complaintId, { status }, { new: true });
    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

    res.status(200).json({ message: 'Status updated', complaint });
  } catch (error) {
    next(error);
  }
};

/**
 * שליפת תלונות.
 * אם המשתמש הוא אדמין/תומך, יחזיר את כל התלונות.
 * אם המשתמש הוא משתמש רגיל, יחזיר רק את התלונות שנוצרו על ידו.
 */
// הגדרת טיפוס מקומי אם לא קיים קובץ טיפוסים
type AuthenticatedRequest = Request & { u?: any };

export const getComplaints = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const user = req.u;
        console.log('User object from token (req.u):', user);

        if (!user || (!user.userId && !user.expertId) || !user.role) {
            console.log('Unauthorized: User not authenticated or missing user data. Received user:', user);
            return res.status(401).json({ message: 'Unauthorized: User not authenticated or missing user data.' });
        }

        let complaints;
        if (user.role === 'admin' || user.role === 'support') {
            complaints = await ComplaintModel.find();
        } else if (user.role === 'parent' || user.role === 'user') {
            complaints = await ComplaintModel.find({ $or: [{ createdBy: user.userId }, { reporterEmail: user.email }] });
        } else if (user.role === 'expert') {
            complaints = await ComplaintModel.find({ $or: [
                { expertId: user.expertId },
                { againstUser: user.expertId }
            ] });
        } else {
            return res.status(403).json({ message: 'Forbidden: Insufficient role permissions.' });
        }
        res.status(200).json({ complaints });
    } catch (error) {
        console.error('Error in getComplaintsController:', error);
    
        next(error); 
    }
};