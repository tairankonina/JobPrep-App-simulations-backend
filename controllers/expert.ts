import { CustomRequest } from '../types/customRequest';
import bcrypt from 'bcrypt';
import { expertModel, validateAutoMessage, validateAvailability, validateIsVisibleToCandidates } from "../models/expert";
import { generateTokenForExpert } from "../utils/generateToken";
import { validateExpert } from '../models/expert';
import e, { Request, RequestHandler, Response } from 'express';
import { parseField } from '../utils/parseField';
import { orderedSimulationModel } from '../models/orderedSimulation';
import { getDateKey, splitRangeBySimulation } from '../utils/availabilityHelpers';
import { simulationModel } from '../models/simulation';
import { getCategoryNameById } from '../utils/categoryMappings';
import { isValidObjectId } from 'mongoose';
import { RRule, Weekday, Frequency } from "rrule";
import { validateObjectId } from '../utils/validators';
import { getExpertStats } from '../utils/expertStats';
import { userModel } from '../models/user';


/**
 * הרשמה של מומחה חדש.
 * @param req.body פרטי הרשמה מלאים של המומחה.
 * @returns Promise<void>
 */
export async function signupExpert(req: CustomRequest, res: Response): Promise<void> {
    const { firstName, lastName, email, profilPicture, password, linkedinUrl, professionalFields, availability, yearsOfExperience } = req.body;
    const parsedProfessionalFields = parseField(professionalFields);
    const parsedAvailability = parseField(availability) || [];
    const { error } = validateExpert({ ...req.body, professionalFields: parsedProfessionalFields, availability: parsedAvailability });

    if (error) {
        const messages = error.details.map((err) => err.message);
        res.status(400).json({ message: 'Validation failed', details: messages });
        return;
    }
    try {
        const existing = await expertModel.findOne({ email });
        if (existing) {
            res.status(400).json({ message: 'Expert with this email already exists' });
            return;
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newExpert = new expertModel({ firstName, lastName, email, profilPicture, password: hashedPassword, linkedinUrl, professionalFields: parsedProfessionalFields, availability: parsedAvailability, yearsOfExperience, documentsUsageApproved: false });
        console.log('Before save:', newExpert);

        const savedExpert = await newExpert.save();

        if (!savedExpert) {
            res.status(500).json({ message: 'Failed to save expert' });
            return;
        }

        const token = generateTokenForExpert(savedExpert);
        console.log('Expert signed up successfully:', savedExpert);

        const { password: _, ...expertResponse } = savedExpert.toObject();
        res.status(201).json({ expert: expertResponse, token });


    } catch (err: any) {
        res.status(400).json({ title: "Error", message: err.message });
    }
}


/**
 * עדכון זמינויות למומחה.
 * @param req.params.id מזהה המומחה.
 * @param req.body.availability מערך זמינויות מעודכן.
 * @returns Promise<void>
 */
export async function updateAvailability(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    const { availability } = req.body;
    const allowedFields = ["availability"];
    const invalidFields = Object.keys(req.body).filter(field => !allowedFields.includes(field));
    if (invalidFields.length > 0) {
        res.status(400).json({ title: "Invalid fields", message: `You can only update availability. Invalid fields: ${invalidFields.join(", ")}` });
        return;
    }

    const { error } = validateAvailability(availability);
    if (error) {
        res.status(400).json({ title: "Validation Error", message: error.details.map(err => err.message).join(", ") });
        return;
    }
    try {
        const updatedExpert = await expertModel.findByIdAndUpdate(id, { availability }, { new: true, runValidators: true });
        if (!updatedExpert) {
            res.status(404).json({ title: "Not Found", message: "Expert not found" });
            return;
        }

        res.json({ message: "Availability updated successfully", updatedExpert });

    } catch (error) {
        res.status(500).json({ title: "Internal Server Error", message: error });
    }
}


/**
 * קבלת שעות זמינות פנויות למומחה.
 * @param req.params.id מזהה המומחה.
 * @returns Promise<void>
 */
export async function getAvailableHours(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    try {
        const expert = await expertModel.findById(id);
        if (!expert) {
            res.status(404).json({ message: 'There is no such expert' });
            return;
        }
        let availableHours = JSON.parse(JSON.stringify(expert.availability));
        const simulations = await orderedSimulationModel.find({ expertId: id });

        const simulationDates = simulations.reduce((acc: Record<string, { startTime: string, endTime: string }[]>, sim) => {
            const dateKey = getDateKey(sim.date);
            acc[dateKey] = acc[dateKey] || [];
            acc[dateKey].push({ startTime: sim.startTime, endTime: sim.endTime });
            return acc;
        }, {});
        availableHours = availableHours.map((availability: any) => {
            const dateKey = getDateKey(availability.date);
            const daySimulations = simulationDates[dateKey] || [];

            const filteredHours = availability.availableHours.flatMap((range: string) => {
                return daySimulations.reduce((ranges, simulation) => {
                    return ranges.flatMap(r => splitRangeBySimulation(r, simulation));
                }, [range]);
            });
            return { ...availability, availableHours: filteredHours };
        });
        res.status(200).json(availableHours);
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
}

/**
 * אימות מומחה על ידי מנהל מערכת (הגדרת נראות למועמדים).
 * @param req.params.id מזהה המומחה.
 * @param req.body.isVisibleToCandidates האם המומחה גלוי (boolean).
 * @returns Promise<void>
 */
export async function expertVerification(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { isVisibleToCandidates } = req.body;

    const allowedFields = ["isVisibleToCandidates"];
    const invalidFields = Object.keys(req.body).filter(field => !allowedFields.includes(field));
    if (invalidFields.length > 0) {
        res.status(400).json({ title: "Invalid fields", message: `You can only update isVisibleToCandidates. Invalid fields: ${invalidFields.join(", ")}` });
        return;
    }

    const { error } = validateIsVisibleToCandidates(req.body);
    if (error) {
        res.status(400).json({ title: "Validation error", message: error.details.map(d => d.message).join(', ') });
        return;
    }

    try {
        const updatedExpert = await expertModel.findByIdAndUpdate(id, { isVisibleToCandidates }, { new: true, runValidators: true });

        if (!updatedExpert) {
            res.status(404).json({ title: "Not Found", message: "Expert not found" });
            return;
        }

        res.json({ message: "Visibility updated successfully", updatedExpert });

    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
}


/**
 * עדכון או השבתה של הודעה אוטומטית למומחה.
 * @param req.params.id מזהה המומחה.
 * @param req.body.type סוג ההודעה ('noAvailability'/'beforeSimulation'/'technicalUpdate').
 * @param req.body.message תוכן ההודעה (אם מופעל).
 * @param req.body.enabled האם ההודעה פעילה (boolean).
 * @returns Promise<void>
 */
export async function updateExpertAutoMessage(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { type, message, enabled } = req.body;

    if (!['noAvailability', 'beforeSimulation', 'technicalUpdate'].includes(type)) {
        res.status(400).json({ error: 'Invalid type. Allowed types are: noAvailability, beforeSimulation, technicalUpdate.' });
        return;
    }

    const { error } = validateAutoMessage(req.body);
    if (error) {
        res.status(400).json({ title: "Validation error", message: error.details.map(d => d.message).join(', ') });
        return;
    }

    try {
        const expert = await expertModel.findById(id);
        if (!expert) {
            res.status(404).json({ error: 'Expert not found' });
            return;
        }
        const currentAutoMessage = expert.autoMessage?.[type as "noAvailability" | "beforeSimulation" | "technicalUpdate"];
        if (!currentAutoMessage) {
            res.status(400).json({ error: `Auto message for '${type}' not found or is invalid.` });
            return;
        }
        if (enabled === false) {
            currentAutoMessage.enabled = false;
        } else if (enabled === true) {
            if (message || currentAutoMessage.message) {
                currentAutoMessage.message = message || currentAutoMessage.message;
                currentAutoMessage.enabled = true;
            } else {
                res.status(400).json({ error: 'Auto message content is required when enabling and no previous message exists.' });
                return;
            }
        }
        await expert.save();
        res.status(200).json({ success: true, autoMessage: currentAutoMessage });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
}


/**
 * מומחה מאשר או דוחה שימוש במסמכים שהעלה.
 * @param req.params.id מזהה המומחה.
 * @param req.body.documentsUsageApproved אישור שימוש במסמכים (boolean).
 * @returns Promise<void>
 */
export const updateDocumentsUsageApproval = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const { documentsUsageApproved } = req.body;

    const validationErrorResponse = (message: string, errors: string[]) => {
        return res.status(400).json({ message, errors });
    };

    if (documentsUsageApproved === undefined || documentsUsageApproved === null) {
        validationErrorResponse('Validation error', ['documentsUsageApproved is required.']);
        return
    }

    if (typeof documentsUsageApproved !== 'boolean') {
        validationErrorResponse('Validation error', ['documentsUsageApproved must be a boolean.']);
        return
    }

    try {
        const updatedExpert = await expertModel.findByIdAndUpdate(
            id,
            { documentsUsageApproved },
            { new: true, runValidators: true }
        );

        if (!updatedExpert) {
            res.status(404).json({
                message: `Expert with id ${id} not found.`,
            });
            return
        }

        res.status(200).json({
            message: 'Documents usage approval updated successfully.',
            expert: updatedExpert,
        });
    } catch (err) {
        console.error('Error updating documents usage approval:', err);

        res.status(500).json({
            message: 'Internal server error',
            error: err instanceof Error ? err.message : 'Unknown error',
        });
    }
};

/**
 * עדכון תמחור עבור תחום מקצועי ומשך זמן.
 * @param req.params.id מזהה המומחה.
 * @param req.body.field מזהה התחום המקצועי.
 * @param req.body.duration משך הסימולציה בדקות (30, 45, 60).
 * @param req.body.price המחיר החדש.
 * @returns Promise<void>
 */
export async function updateExpertPricing(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    let { field, duration, price } = req.body;

    duration = typeof duration === 'string' ? parseInt(duration, 10) : duration;
    price = typeof price === 'string' ? parseFloat(price) : price;
    field = typeof field === 'string' ? field.trim() : field;

    if (!field || duration === undefined || price === undefined) {
        res.status(400).json({ message: 'Missing field, duration, or price in request body.' });
        return;
    }

    if (typeof field !== 'string' || isNaN(duration) || isNaN(price)) {
        res.status(400).json({ message: 'Invalid data types: field must be a string, duration and price must be valid numbers.' });
        return;
    }

    if (duration < 15 || duration > 180) {
        res.status(400).json({ message: 'Duration must be between 15 and 180 minutes.' });
        return;
    }

    if (price < 0) {
        res.status(400).json({ message: 'Price must be a non-negative number.' });
        return;
    }

    try {
        const simulation = await simulationModel.findOne({ expertId: id, professionalField: field });
        if (!simulation) {
            res.status(404).json({ message: 'Simulation entry not found for this expert and field.' });
            return;
        }

        const durationStr = duration.toString() as '30' | '45' | '60';
        if (!['30', '45', '60'].includes(durationStr)) {
            res.status(400).json({ message: 'Only durations of 30, 45, or 60 minutes are supported in this version.' });
            return;
        }

        if (!simulation.pricing) {
            simulation.pricing = { 30: 0, 45: 0, 60: 0 };
        }

        simulation.pricing[durationStr] = price;
        await simulation.save();

        res.status(200).json({
            message: 'Pricing updated successfully',
            updatedPricing: { field, duration, price }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * קבלת פרטי תמחור של מומחה.
 * @param req.params.id מזהה המומחה.
 * @returns Promise<void>
 */
export async function getExpertPricing(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
        const simulations = await simulationModel.find({ expertId: id }).populate('professionalField');

        if (!simulations || simulations.length === 0) {
            res.status(404).json({ message: 'No pricing simulations found for this expert.' });
            return;
        }

        const pricingData = await Promise.all(simulations.map(async (sim) => {
            const fieldName = await getCategoryNameById(sim.professionalField?._id.toString());
            return { fieldId: sim.professionalField?._id, fieldName, pricing: sim.pricing };
        }));

        res.status(200).json({ pricing: pricingData });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * עדכון פרטי תשלום של מומחה.
 * @param req.params.id מזהה המומחה.
 * @param req.body.paymentDetails פרטי תשלום (method, iban, bankName, accountNumber).
 * @returns Promise<void>
 */
export const updateExpertPaymentDetails = async (req: Request, res: Response): Promise<void> => {
    const expertId = req.params.id;
    if (!isValidObjectId(expertId)) {
        res.status(400).json({
            title: 'Bad Request',
            message: 'Invalid expert ID',
        });
        return;
    }

    const { method, iban, bankName, accountNumber } = req.body.paymentDetails;

    if (!iban || !bankName || !accountNumber) {
        res.status(400).json({
            title: 'Validation error',
            message: 'IBAN, bank name, and account number are required',
        });
        ;
    }

    try {
        const updatedExpert = await expertModel.findByIdAndUpdate(expertId, { paymentDetails: { method, iban, bankName, accountNumber } }, { new: true, }).exec();
        if (!updatedExpert) {
            res.status(404).json({
                title: 'Not Found',
                message: 'Expert not found',
            });

        }


        res.status(200).json({
            message: 'Payment details updated successfully',
            data: updatedExpert

        });
    } catch (error: any) {
        console.error('Error updating payment details:', error);
        res.status(500).json({
            title: 'Server error',
            message: error?.message || 'Failed to update payment details',
        });
    }
};


/**
 * הגדרת זמינות חוזרת למומחה באמצעות RRule.
 * @param req.body.expertId מזהה המומחה.
 * @param req.body.recurringDays ימים וטווחי זמנים לזמינות חוזרת.
 * @param req.body.startDate תאריך התחלה.
 * @param req.body.endDate (אופציונלי) תאריך סיום.
 * @returns Promise<void>
 */
type TimeRange = string;
interface RecurringDay {
    dayOfWeek: number;
    timeRanges: TimeRange[];
}

interface ReqBody {
    expertId: string;
    recurringDays: RecurringDay[];
    startDate: string;
    endDate?: string;
}

const weekDayMap: Record<number, Weekday> = {
    0: RRule.SU, 1: RRule.MO, 2: RRule.TU, 3: RRule.WE,
    4: RRule.TH, 5: RRule.FR, 6: RRule.SA,
};



export const setRecurringAvailability: RequestHandler = async (req, res) => {
    try {
        const { expertId, recurringDays, startDate, endDate } = req.body as ReqBody;


        if (!expertId || !recurringDays?.length || !startDate) {
            res.status(400).json({ error: "Missing required fields: expertId, recurringDays, or startDate" });
            return;
        }

        const start = new Date(startDate);
        if (isNaN(start.getTime())) {
            res.status(400).json({ error: "Invalid startDate" });
            return;
        }

        const until = endDate ? new Date(endDate) : new Date(start.getFullYear() + 1, start.getMonth(), start.getDate());

        const expert = await expertModel.findById(expertId);
        if (!expert) {
            res.status(404).json({ error: "Expert not found" });
            return;
        }

        expert.availability = expert.availability || [];


        const existingDates = new Map<string, Set<string>>();
        for (const entry of expert.availability) {
            const key = entry.date.toISOString().slice(0, 10);
            const set = existingDates.get(key) || new Set();
            entry.availableHours.forEach((h: string) => set.add(h));
            existingDates.set(key, set);
        }


        const newEntries = recurringDays.flatMap(({ dayOfWeek, timeRanges }) => {
            const rule = new RRule({
                freq: RRule.WEEKLY,
                byweekday: weekDayMap[dayOfWeek],
                dtstart: start,
                until,
            });

            return rule.all().flatMap(date => {
                const key = date.toISOString().slice(0, 10);
                const existingHours = existingDates.get(key) || new Set();
                const newHours = timeRanges.filter(t => !existingHours.has(t));

                if (newHours.length === 0) return [];

                existingHours.forEach(h => newHours.includes(h) || existingHours.add(h));
                existingDates.set(key, new Set([...existingHours, ...newHours]));

                return [{
                    date,
                    availableHours: newHours,
                }];
            });
        });

        if (!newEntries.length) {
            res.status(200).json({ message: "No new availability was added" });
            return;
        }

        expert.availability.push(...newEntries);
        await expert.save();

        res.status(200).json({
            message: "Recurring availability successfully added",
            added: newEntries.length,
            data: newEntries,
        });
    } catch (error) {
        console.error("Error in setRecurringAvailability:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};

/**
 * קבלת נתוני לוח הבקרה של מומחה (דירוג ממוצע, סימולציות, הכנסה).
 * @param req.params.id מזהה המומחה.
 * @param req.query.months (אופציונלי) מספר חודשים אחורה.
 * @param req.query.week (אופציונלי) מספר שבועות אחורה.
 * @returns Promise<void>
 */
export async function getExpertDashboard(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { months, week } = req.query;

    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid expert ID format' });
        return;
    }
    const parsedMonths = typeof months === 'string' ? parseInt(months) : 1;
    const parsedWeeks = typeof week === 'string' ? parseInt(week) : 1;
    if (isNaN(parsedMonths) || isNaN(parsedWeeks)) {
        res.status(400).json({ message: 'Invalid query parameters' });
        return;
    }
    try {
        const expert = await expertModel.findById(id);
        if (!expert) {
            res.status(400).json({ message: 'No such expert' });
            return;
        }
        const { income, simulations } = await getExpertStats(id, parsedMonths, parsedWeeks);
        const expertDashboard = { avgRating: expert.avgRate, simulations, currentIncome: income };
        res.status(200).json(expertDashboard);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error });
    }
}

/**
 * קבלת רשימת כל המומחים הגלויים למועמדים.
 * @returns Promise<void>
 */
export async function getAllExperts(req: Request, res: Response): Promise<void> {
    try {
        const experts = await expertModel.find({ isVisibleToCandidates: true }).select('-password -__v');
        if (!experts || experts.length === 0) {
            res.status(404).json({ message: 'No experts found' });
            return;
        }
        res.status(200).json(experts);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * קבלת פרטי מומחה לפי מזהה.
 * @param req.params.id מזהה המומחה.
 * @returns Promise<void>
 */
export async function getExpertById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid expert ID format' });
        return;
    }
    try {
        const expert = await expertModel.findById(id).select('-password -__v');
        if (!expert) {
            res.status(404).json({ message: 'Expert not found' });
            return;
        }
        res.status(200).json(expert);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * פונקציה שמחזירה הודעות אוטמטיות של מומחה אם יש 
 @param req.params.id מזהה המומחה.
 @returns Promise<void>
 */
export async function getExpertAutoMessages(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
        const expert = await expertModel.findById(id).select('autoMessage');
        if (!expert) {
            res.status(404).json({ message: 'Expert not found' });
            return;
        }

        const autoMessages = expert.autoMessage || {};
        res.status(200).json(autoMessages);
    } catch (error) {
        console.error('Error fetching expert auto messages:', error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * החזרת סימולציות שהוזמנו עבור מומחה מסוים 
  @param req.params.id מזהה המומחה.
  @returns Promise<void>
 */
export async function getScheduledSimulationsForExpert(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    if (!validateObjectId(id)) {
        res.status(400).json({ message: 'Invalid expert ID format' });
        return;
    }
    try {
        const orderedSimulations = await orderedSimulationModel.find({ expertId: id, status: 'scheduled' }).populate('simulation')
        if (!orderedSimulations || orderedSimulations.length === 0) {
            res.status(404).json({ message: 'No ordered simulations found for this expert' });
            return;
        }
        res.status(200).json(orderedSimulations);
    } catch (error) {
        console.error('Error fetching ordered simulations:', error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * אישור סימולציה על ידי מומחה.
 * שליחת מייל למשתמש על שהסימולציה שלו אושרה +
  @param req.params.id מזהה הסימולציה.
  @param req.body.approvedBy מזהה המומחה המאשר.
  @returns Promise<void>
 */
export async function approveSimulation(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { approvedBy } = req.body;

    if (!validateObjectId(id) || !validateObjectId(approvedBy)) {
        res.status(400).json({ message: 'Invalid simulation or expert ID format' });
        return;
    }

    try {
        const orderedSimulation = await orderedSimulationModel.findById(id)
        if (!orderedSimulation) {
            res.status(404).json({ message: 'Ordered simulation not found' });
            return;
        }

        if (orderedSimulation.status !== 'scheduled') {
            res.status(400).json({ message: 'Simulation is not in scheduled status' });
            return;
        }

        orderedSimulation.status = 'approved';
        await orderedSimulation.save();

        res.status(200).json({ message: 'Simulation approved successfully', orderedSimulation });
    } catch (error) {
        console.error('Error approving simulation:', error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}

// עדכון זמינות שבועית למומחה (קלט weeklyAvailability, שמירה ל-availability כתאריכים עתידיים)
export async function updateWeeklyAvailability(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const body = req.body;
    const allowedFields = ["weeklyAvailability"];
    const invalidFields = Object.keys(body).filter(field => !allowedFields.includes(field));
    if (invalidFields.length > 0) {
        res.status(400).json({ title: "Invalid fields", message: `You can only update weeklyAvailability. Invalid fields: ${invalidFields.join(", ")}` });
        return;
    }

    let parsedWeeklyAvailability;
    try {
        parsedWeeklyAvailability = typeof body.weeklyAvailability === 'string' ? JSON.parse(body.weeklyAvailability) : body.weeklyAvailability;
    } catch (e) {
        res.status(400).json({ title: "Validation Error", message: "Invalid weeklyAvailability format" });
        return;
    }

    const today = new Date();
    const daysToGenerate = 7; 
    const availability: any[] = [];
    for (let i = 0; i < daysToGenerate; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        const dayOfWeek = date.getDay(); 
        const weekly = parsedWeeklyAvailability.find((w: any) => Number(w.dayOfWeek) === dayOfWeek || w.dayOfWeek === dayOfWeek);
        if (weekly && Array.isArray(weekly.availableHours) && weekly.availableHours.length > 0) {
            availability.push({ date, availableHours: weekly.availableHours });
        }
    }

    try {
        const updatedExpert = await expertModel.findByIdAndUpdate(id, { availability }, { new: true });
        if (!updatedExpert) {
            res.status(404).json({ title: "Not Found", message: "Expert not found" });
            return;
        }
        res.json({ message: "Weekly availability updated successfully", availability });
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
}