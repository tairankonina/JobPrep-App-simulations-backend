
import { orderedSimulationModel } from "../models/orderedSimulation";
import { expertModel } from "../models/expert";

export async function updateExpertAvgRating(expertId: any): Promise<void> {

    const simulations = await orderedSimulationModel.find({
        expertId: expertId,
        rating: { $exists: true },
        status: "completed"
    });

    if (simulations.length === 0) return;

    const totalRating = simulations.reduce((sum, sim) => sum + (sim.rating || 0), 0);
    const averageRating = totalRating / simulations.length;
    await expertModel.findByIdAndUpdate(expertId, { avgRate: averageRating }, { new: true });
};
