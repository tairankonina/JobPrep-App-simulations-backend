import { expertPaymentModel } from "../models/expertPayment";
import { Types } from "mongoose";
import { orderedSimulationModel } from "../models/orderedSimulation";

// מחזירה את ההכנסה ופרטי הסימולציות של מומחה לפי שבועות או חודשים אחורה
export const getExpertStats = async (expertId: string, months: number , weeks: number): Promise<{
    income: number;
    simulations: any[];
}> => {
    const now = new Date();
    let startDate: Date;
    if (weeks) {
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7 * weeks);
    } else {
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - months);
    }

    const [payments, simulations] = await Promise.all([
        expertPaymentModel.find({ expertId: new Types.ObjectId(expertId), paidAt: { $gte: startDate, $lte: now }, }),
        orderedSimulationModel.find({ expertId: new Types.ObjectId(expertId), date: { $gte: startDate, $lte: now }, }),
    ]);
    const income = payments.reduce((sum, payment) => sum + payment.amount, 0);
    return { income, simulations };
};

