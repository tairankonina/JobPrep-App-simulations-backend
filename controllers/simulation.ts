import { Request, Response } from 'express';
import { simulationModel } from '../models/simulation';

/**
 * מחזירה את כל הסימולציות הקיימות עם פרטי התחום המקצועי
 * @param req - בקשת HTTP, ללא פרמטרים או גוף
 * @param res - תגובה עם מערך סימולציות או הודעת שגיאה
 * @returns Promise<void>
 */
export async function getAllSimulations(req: Request, res: Response): Promise<void> {
    try {
        const simulations = await simulationModel.find().populate('professionalField');

        if (!simulations || simulations.length === 0) {
            res.status(404).json({ message: 'No simulations found.' });
            return;
        }

        res.status(200).json({ simulations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}

/**
 * מחזירה את כל הסימולציות המשוייכות למומחה ספציפי לפי מזהה מומחה
 * @param req.params.id - מזהה המומחה (string)
 * @param req - בקשת HTTP עם פרמטר מזהה מומחה
 * @param res - תגובה עם מערך סימולציות או הודעת שגיאה
 * @returns Promise<void>
 */
export async function getExpertSimulations(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
        const simulations = await simulationModel.find({ expertId: id }).populate('professionalField');

        if (!simulations || simulations.length === 0) {
            res.status(404).json({ message: 'No simulations found for this expert.' });
            return;
        }

        res.status(200).json({ simulations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error', error });
    }
}
export async function getCandidateProgress(req: Request, res: Response): Promise<void> {
  const { candidateId } = req.params;

  try {
    const simulations = await simulationModel.find({ candidate_id: candidateId });

    const totalSimulations = simulations.length;
    console.log(`Total simulations for candidate ${candidateId}: ${totalSimulations}`);
    const ratedSimulations = simulations.filter(s => s.avgRate !== undefined);
    console.log(`Rated simulations for candidate ${candidateId}: ${ratedSimulations.length}`);
    const averageRating =
      ratedSimulations.length > 0
        ? ratedSimulations.reduce((sum, s) => sum + (s.avgRate ?? 0), 0) / ratedSimulations.length
        : null;

    res.status(200).json({
      candidateId,
      totalSimulations,
      averageRating: averageRating !== null ? Number(averageRating.toFixed(2)) : 'No ratings yet',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
}
