import { expertModel, validateIsVisibleToCandidates } from "../models/expert";
import { Request, Response } from 'express';
import { orderedSimulationModel } from "../models/orderedSimulation";
import { userModel } from "../models/user";


/**
 * אימות מומחה על ידי מנהל מערכת (הגדרת נראות למועמדים).
 * @param req.params.id מזהה המומחה.
 * @param req.body.isVisibleToCandidates האם המומחה גלוי למועמדים (boolean).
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
 * קבלת סטטיסטיקות שימוש למנהל המערכת.
 * כולל מספר סימולציות, שיעור הצלחה, דירוג ממוצע וכמות משתמשים פעילים.
 * @returns Promise<void>
 */
export async function getAdminStats(req: Request, res: Response): Promise<void> {
    try {
        const [stats] = await orderedSimulationModel.aggregate([
            {
                $match: { status: { $in: ["completed", "failed"] } }
            },
            {
                $facet: {
                    totalSimulations: [{ $count: "count" }],
                    successfulSimulations: [
                        { $match: { status: "completed" } },
                        { $count: "count" }
                    ],
                    avgRating: [
                        { $match: { rating: { $type: "number" } } },
                        { $group: { _id: null, avg: { $avg: "$rating" } } }
                    ]
                }
            }
        ]);

        const total = stats.totalSimulations[0]?.count ?? 0;
        const successful = stats.successfulSimulations[0]?.count ?? 0;
        const avgRating = stats.avgRating[0]?.avg ?? null;
        const successRate = total > 0 ? Number(((successful / total) * 100).toFixed(2)) : null;
        const activeUsersCount = await userModel.countDocuments({ activity: true });

        res.status(200).json({avgRating,totalSimulations: total,successRate,activeUsers: activeUsersCount});
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
}
