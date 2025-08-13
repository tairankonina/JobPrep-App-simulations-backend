import { expertPaymentModel } from "../models/expertPayment";
import { orderedSimulationModel } from "../models/orderedSimulation";
import { simulationModel } from "../models/simulation";

const VAT_PERCENTAGE = 17;
const COMMISSION_PERCENTAGE = 15;

//חישוב תשלום לסימולציה
export async function calculatePayment(orderedSimulation: any): Promise<{grossAmount: number;commissionAmount: number;commissionPercentage: number;vatAmount: number;vatPercentage: number;netAmount: number;}> {
    const simulation = await simulationModel.findById(orderedSimulation.simulation);
    if (!simulation || !simulation.pricing) {
        throw new Error("Simulation or pricing data not found");
    }
    const duration = orderedSimulation.duration as 30 | 45 | 60;
    const grossAmount = simulation.pricing[duration];
    if (grossAmount === undefined) {
        throw new Error(`No pricing found for duration ${duration}`);
    }
    const commissionAmount = grossAmount * (COMMISSION_PERCENTAGE / 100);
    const vatAmount = commissionAmount * (VAT_PERCENTAGE / 100);
    const netAmount = grossAmount - commissionAmount - vatAmount;
    return { grossAmount, commissionAmount, commissionPercentage: COMMISSION_PERCENTAGE, vatAmount, vatPercentage: VAT_PERCENTAGE, netAmount, };
}



//עדכון תשלום עבור סימולציה בסיומה
export async function onSimulationCompleted(simulationId: string) {
    const simulation = await orderedSimulationModel.findById(simulationId);
    if (!simulation || simulation.status !== 'completed') return;

    const paymentAmount = await calculatePayment(simulation);

    await expertPaymentModel.create({ expertId: simulation.expertId, amount: paymentAmount, paidAt: new Date(), simulation: simulation._id, note: 'Payment for completed simulation', });
}
