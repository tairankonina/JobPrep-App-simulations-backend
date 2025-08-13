import { Request, Response } from 'express';
import { orderedSimulationModel, validateSimulationRating, validateSimulationIssue, validateOrderedSimulation } from '../models/orderedSimulation';
import { expertModel } from '../models/expert';
import { userModel } from '../models/user';
import { validateObjectId } from '../utils/validators';
import { updateExpertAvgRating } from '../middlewares/calculateAvgRating';
import { simulationMailReminderModel } from '../models/SimulationMailReminder';
import mongoose, { Types } from 'mongoose';
import { onSimulationCompleted } from '../utils/simulationPayment';

/**
 * עדכון סטטוס סימולציה להושלמה ועיבוד תשלום.
 * @param req.params.id מזהה הסימולציה.
 * @returns Promise<void>
 */
export async function completeSimulation(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    try {
        const simulation = await orderedSimulationModel.findById(id);
        if (!simulation) {
            res.status(404).json({ message: 'Simulation not found' });
            return;
        }
        if (simulation.status === 'completed') {
            res.status(400).json({ message: 'Simulation is already completed' });
            return;
        }
        simulation.status = 'completed';
        await simulation.save();
        await onSimulationCompleted(simulation._id.toString());
        res.json({ message: 'Simulation marked as completed and payment created', simulation });
    } catch (error) {
        res.status(500).json({ message: 'Error completing simulation' });
    }
}

/**
 * דירוג מומחה לאחר סימולציה שהושלמה.
 * @param req.params.id מזהה הסימולציה.
 * @param req.body.rating דירוג המומחה (מספר).
 * @param req.body.comment תגובה (אופציונלי).
 * @returns Promise<void>
 */
export async function rateExpertAfterSimulation(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const body = req.body;
    const { error } = validateSimulationRating(body);
    if (error) {
        res.status(400).json({ message: error.details[0].message });
        return;
    }

    try {
        const simulation = await orderedSimulationModel.findById(id);
        if (!simulation) {
            res.status(404).json({ message: 'There is no such simulation' });
            return;
        }
        if (simulation.status !== 'completed') {
            res.status(400).json({ message: 'You can only rate completed simulations' });
            return;
        }

        if (body.rating) {
            simulation.rating = body.rating;
        }
        if (body.comment) {
            simulation.comment = body.comment;
        }
        await simulation.save();
        updateExpertAvgRating(simulation.expertId);
        res.json({ message: "rating updated successfully", simulation });
    }
    catch (error) {
        console.error('rateExpertAfterSimulation error:', error); // הוספת הדפסת שגיאה
        res.status(500).json({ message: 'Error processing the request', error: error instanceof Error ? error.message : error });
    }
}

/**
 * שליחת תזכורת למשתמש ולמומחה לפני סימולציה.
 * @param req.params.simId מזהה הסימולציה.
 * @returns Promise<void>
 */
export async function ReimindBeforeSimultion(req: Request, res: Response): Promise<void> {
    const { simId } = req.params;

    if (!validateObjectId(simId)) {
        res.status(400).json({ message: 'Invalid simulation ID format' });
        return;
    }
    try {
        const simulation = await orderedSimulationModel.findById(simId);
        if (!simulation) {
            res.status(404).json({ message: 'Simulation not found' });
            return;
        }
        const [user, expert] = await Promise.all([
            simulation.userId ? userModel.findById(simulation.userId) : null,
            simulation.expertId ? expertModel.findById(simulation.expertId) : null,
        ]);

        if (!user || !expert) {
            res.status(404).json({ message: 'User or expert not found' });
            return
        }

        const { date, startTime } = simulation;
        const simulationDate = new Date(date);

        if (isNaN(simulationDate.getTime())) {
            res.status(400).json({ message: 'Invalid simulation date format' });
            return;

        }

        const [hours, minutes] = startTime.split(':').map(Number);
        if (isNaN(hours) || isNaN(minutes)) {
            res.status(400).json({ message: 'Invalid start time format' });
            return;
        }

        simulationDate.setHours(hours, minutes, 0, 0);
        const reminderTime = new Date(simulationDate.getTime() - 60 * 60 * 1000);

        await new simulationMailReminderModel({ simulationId: simId, userEmail: user.email, expertEmail: expert.email, sendAt: reminderTime, sent: false, }).save();

        res.status(200).json({ message: 'The reminder has been scheduled.' });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error });
    }
}

/**
 * אחזור היסטוריית סימולציות עבור מומחה או משתמש.
 * @param req.params.id מזהה המומחה/משתמש.
 * @returns Promise<void>
 */
export async function simulationHistory(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid user ID format' });
        return;
    }

    try {
        let user = await expertModel.findById(id);
        let type = "expert";
        if (!user) {
            user = await userModel.findById(id);
            type = "user";
            if (!user) {
                res.status(404).json({ message: 'No such user or expert with this ID' });
                return;
            }
        }
        let simulationHistory: any;
        if (type === "expert") {
            simulationHistory = await orderedSimulationModel.find({ expertId: id })
        } else {
            simulationHistory = await orderedSimulationModel.find({ userId: id })
        }
        if (!simulationHistory || simulationHistory.length === 0) {
            res.status(404).json({ message: 'No simulations found for this user/expert' });
            return;
        }

        res.status(200).json({ simulationHistory });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'An error occurred while processing the request.' });
    }
}

const isValidTime = (time: string) => /^\d{2}:\d{2}$/.test(time);

/**
 * פונקציית עזר להוספת לוגים לאובייקט סימולציה.
 * @param simulation אובייקט הסימולציה שאליו יש להוסיף את הלוג.
 * @param message הודעת הלוג.
 */
function addLog(simulation: any, message: string) {
    simulation.logs.push({ message, timestamp: new Date() });
}

/**
 * יצירת סימולציה חדשה.
 * @param req.body.userId מזהה המשתמש המזמין.
 * @param req.body.expertId מזהה המומחה המבוקש.
 * @param req.body.date תאריך הסימולציה (פורמט ISO 8601, לדוגמה "YYYY-MM-DD").
 * @param req.body.startTime שעת התחלה של הסימולציה (פורמט "HH:mm").
 * @param req.body.endTime שעת סיום של הסימולציה (פורמט "HH:mm").
 * @param req.body.categoryId מזהה קטגוריית הסימולציה (אופציונלי).
 * @param req.body.simulation מזהה הסימולציה (אופציונלי).
 * @param req.body.status סטטוס הסימולציה (אופציונלי, ברירת מחדל: "scheduled").
 * @returns Promise<void>
 */
export const createSimulationOrder = async (req: Request, res: Response) => {
    try {
        const { error } = validateOrderedSimulation(req.body);
        if (error) {
            return res.status(400).json({ message: error.details[0].message });
        }

        const { userId, expertId, startTime, endTime, categoryId, simulation: simulationId } = req.body;
        const date = new Date(req.body.date).toISOString().split("T")[0];
        const todayStr = new Date().toISOString().split("T")[0];

        if (Date.parse(date) < Date.parse(todayStr)) {
            return res.status(400).json({ message: 'Cannot book a simulation in the past.' });
        }
        let { status, duration } = req.body;

        const expert = await expertModel.findById(expertId);
        if (!expert) {
            return res.status(404).json({ message: 'Expert not found' });
        }

        // בדיקת זמינות גמישה: האם טווח הסימולציה נמצא בתוך טווחי הזמינות של המומחה
        const isAvailable = expert.availability.some(avail => {
            const availStart = avail.date.toISOString().split("T")[0];
            if (availStart !== date) return false;
            return avail.availableHours.some(hour => {
                const [availFrom, availTo] = hour.replace(/\s+/g, "").split("-");
                // המרה לדקות
                const [availFromH, availFromM] = availFrom.split(":").map(Number);
                const [availToH, availToM] = availTo.split(":").map(Number);
                const [startH, startM] = startTime.split(":").map(Number);
                const [endH, endM] = endTime.split(":").map(Number);
                const availFromMin = availFromH * 60 + availFromM;
                const availToMin = availToH * 60 + availToM;
                const simStartMin = startH * 60 + startM;
                const simEndMin = endH * 60 + endM;
                // הסימולציה מתחילה אחרי תחילת הזמינות ומסתיימת לפני סיום הזמינות
                return simStartMin >= availFromMin && simEndMin <= availToMin;
            });
        });

        if (!isAvailable) {
            return res.status(400).json({ message: 'Expert is not available at this time.' });
        }

        const existingSimulations = await orderedSimulationModel.find({
            expertId,
            date,
            $or: [
                { startTime: { $lt: endTime }, endTime: { $gt: startTime } }
            ],
        });

        if (existingSimulations.length > 0) {
            return res.status(400).json({ message: 'This expert already has a simulation booked for this time.' });
        }

        if (!duration) {
            const [startHour, startMin] = startTime.split(":").map(Number);
            const [endHour, endMin] = endTime.split(":").map(Number);
            duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
        }

        if (!["completed", "cancelled", "in-progress", "failed", "scheduled"].includes(status)) {
            status = "scheduled";
        }

        const simulationOrder = new orderedSimulationModel({
            userId,
            expertId,
            startTime,
            endTime,
            duration,
            date,
            categoryId,
            status,
            simulation: simulationId
        });

        await simulationOrder.save();

        await expertModel.findByIdAndUpdate(expertId, {
            $inc: { totalSimulations: 1 }
        });

        await userModel.findByIdAndUpdate(userId, {
            $push: { simulation: simulationOrder._id }
        });

        return res.status(201).json({ message: 'Simulation booked successfully.', simulationOrder });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Server error', error: error || 'An unexpected error occurred' });
    }
};

/**
 * שינוי מועד של סימולציה קיימת.
 * @param req.params.simulationId מזהה הסימולציה לשינוי.
 * @param req.body.date התאריך החדש של הסימולציה.
 * @param req.body.startTime שעת ההתחלה החדשה של הסימולציה (פורמט "HH:mm").
 * @param req.body.endTime שעת הסיום החדשה של הסימולציה (פורמט "HH:mm").
 * @param req.body.rescheduledBy הגורם ששינה את מועד הסימולציה.
 * @returns Promise<void>
 */
export const rescheduleSimulationOrder = async (req: Request, res: Response) => {
    try {
        const { simulationId } = req.params;
        const { date, startTime, endTime, rescheduledBy } = req.body;


        if (!date || !startTime || !endTime || !rescheduledBy) {
            return res.status(400).json({ message: 'Missing required fields' });
        }


        if (!isValidTime(startTime) || !isValidTime(endTime)) {
            return res.status(400).json({ message: 'Invalid time format. Use HH:mm' });
        }


        const simulation = await orderedSimulationModel.findById(simulationId);
        if (!simulation) {
            return res.status(404).json({ message: 'Simulation not found' });
        }


        const newDateTime = new Date(`${date}T${startTime}:00`);
        if (newDateTime.getTime() < new Date().getTime()) {
            return res.status(400).json({ message: 'Cannot schedule in the past' });
        }


        const durationMs = new Date(`1970-01-01T${endTime}:00`).getTime() - new Date(`1970-01-01T${startTime}:00`).getTime();
        if (durationMs <= 0) {
            return res.status(400).json({ message: 'End time must be after start time' });
        }


        simulation.date = newDateTime;
        simulation.startTime = startTime;
        simulation.endTime = endTime;
        simulation.duration = durationMs / 60000;
        simulation.status = "in-progress";
        addLog(simulation, `Simulation rescheduled by ${rescheduledBy} to ${date} ${startTime}-${endTime}`);


        await simulation.save();
        return res.status(200).json({ message: 'Simulation rescheduled successfully.', simulation });

    } catch (error: any) {
        console.error(error);
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
};

/**
 * ביטול סימולציה קיימת.
 * @param req.params.simulationId מזהה הסימולציה לביטול.
 * @param req.body.canceledBy הגורם שביטל את הסימולציה.
 * @returns Promise<void>
 */
export const cancelSimulationOrder = async (req: Request, res: Response) => {
    try {
        const { simulationId } = req.params;
        const { canceledBy } = req.body;


        if (!canceledBy) {
            return res.status(400).json({ message: 'Missing field: canceledBy' });
        }


        const simulation = await orderedSimulationModel.findById(simulationId);
        if (!simulation) {
            return res.status(404).json({ message: 'Simulation not found' });
        }


        if (simulation.status === "cancelled") {
            return res.status(400).json({ message: 'Simulation is already canceled, cannot cancel again' });
        }


        simulation.status = "cancelled";
        addLog(simulation, `Simulation canceled by ${canceledBy}`);


        await simulation.save();
        return res.status(200).json({ message: 'Simulation canceled successfully.', simulation });

    } catch (error: any) {
        console.error(error);
        return res.status(500).json({ message: 'Server error', error: error.message });
    }
};

/**
 * דיווח על תקלות בסימולציה.
 * @param req.params.simulationId מזהה הסימולציה שעליה מדווחים.
 * @param req.body.issueDescription תיאור התקלה.
 * @param req.body.issueType סוג התקלה.
 * @param req.body.issueStatus סטטוס התקלה (אופציונלי, ברירת מחדל: 'open').
 * @returns Promise<void>
 */
export async function reportSimulationIssue(req: Request, res: Response): Promise<void> {
    try {
        const { simulationId } = req.params;
        const { issueDescription, issueType, issueStatus } = req.body;

        const { error } = validateSimulationIssue(req.body);
        if (error) {
            res.status(400).json({ message: error.details[0].message });
            return;
        }

        const simulation = await orderedSimulationModel.findById(simulationId);
        if (!simulation) {
            res.status(404).json({ message: 'Simulation not found' });
            return;
        }

        simulation.issueDescription = issueDescription;
        simulation.issueType = issueType;
        simulation.issueStatus = issueStatus || 'open';
        simulation.issueReported = true;

        await simulation.save();

        res.status(200).json({ message: 'Issue reported successfully', simulation });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error || 'An unexpected error occurred' });
    }
}

/**
 * שכפול סימולציה קיימת עם אפשרות לשינוי תאריך ושעות.
 * יוצר סימולציה חדשה על בסיס נתוני סימולציה קיימת.
 * @param req.params.simulationId מזהה הסימולציה לשכפול.
 * @param req.body.newDate התאריך החדש לסימולציה המשוכפלת (אופציונלי).
 * @param req.body.newStartTime שעת ההתחלה החדשה לסימולציה המשוכפלת (אופציונלי).
 * @param req.body.newEndTime שעת הסיום החדשה לסימולציה המשוכפלת (אופציונלי).
 * @returns Promise<void>
 */
export const duplicateSimulation = async (req: Request, res: Response) => {
    try {
        const { simulationId } = req.params;
        const { newDate, newStartTime, newEndTime } = req.body;


        if (!simulationId || !/^[0-9a-fA-F]{24}$/.test(simulationId)) {
            return res.status(400).json({ message: "Invalid simulation ID format" });
        }


        const existingSimulation = await orderedSimulationModel.findById(simulationId);
        if (!existingSimulation) {
            return res.status(404).json({ message: "Simulation not found" });
        }

        const duplicatedSimulationData = {
            userId: existingSimulation.userId,
            expertId: existingSimulation.expertId,
            startTime: newStartTime ?? existingSimulation.startTime,
            endTime: newEndTime ?? existingSimulation.endTime,
            duration: existingSimulation.duration,
            date: newDate ? new Date(newDate) : existingSimulation.date,
            categoryId: existingSimulation.categoryId,
            status: "scheduled",
            simulation: existingSimulation.simulation,
            originalSimulationId: existingSimulation._id,
            duplicateDate: new Date(),
        };


        const duplicatedSimulation = new orderedSimulationModel(duplicatedSimulationData);


        await duplicatedSimulation.save();


        return res.status(201).json({
            message: "Simulation duplicated successfully",
            simulation: duplicatedSimulation,
        });
    } catch (error) {
        console.error("Error duplicating simulation:", error);


        const errorMessage = error instanceof Error ? error.message : "Unknown error";

        return res.status(500).json({
            message: "Internal server error",
            error: errorMessage,
        });
    }
};

interface FeedbackComment {
    userId: Types.ObjectId;
    message: string;
    createdAt: Date;
}

/**
 * הוספת תגובת פידבק לסימולציה.
 * @param req.params.id מזהה הסימולציה.
 * @param req.body.userId מזהה המשתמש שמוסיף את התגובה.
 * @param req.body.message תוכן תגובת הפידבק.
 * @param req.body.createdAt תאריך יצירת התגובה (אופציונלי, ברירת מחדל: הזמן הנוכחי).
 * @returns Promise<void>
 */
export const addFeedbackComment = async (req: Request, res: Response) => {

    try {
        const simulationId = req.params.id;
        const { userId, message, createdAt } = req.body;


        if (!mongoose.Types.ObjectId.isValid(simulationId) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ error: "Invalid simulation ID or user ID." });
        }


        const simulation = await orderedSimulationModel.findById(simulationId);
        if (!simulation) {
            return res.status(404).json({ error: "Simulation not found." });
        }


        const comment: FeedbackComment = {
            userId: new mongoose.Types.ObjectId(userId), // המרה ל-ObjectId
            message,
            createdAt: createdAt ? new Date(createdAt) : new Date()
        };


        simulation.feedbackComments = simulation.feedbackComments || [];
        simulation.feedbackComments.push(comment);


        await simulation.save();

        return res.status(201).json({
            message: "Comment added successfully.",
            feedbackComment: comment
        });
    } catch (error) {
        console.error("Error adding feedback comment:", error);
        return res.status(500).json({ error: "Internal server error." });
    }
};



