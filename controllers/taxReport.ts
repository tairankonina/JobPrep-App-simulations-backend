import { Request, Response } from 'express';
import { validateObjectId } from '../utils/validators';
import { taxReportModel } from '../models/taxReport';
import { sendTaxReportPdf } from '../utils/taxReportPdf';

/**
 * מחזירה דוח מס חודשי כ-PDF עבור המומחה והחודש הנתונים.
 * @param req.params.id מזהה המומחה.
 * @param req.body.month החודש המבוקש (1-12).
 * @param req.body.year השנה המבוקשת.
 * @returns Promise<void>
 */
export async function getMonthlyTaxReport(req: Request, res: Response): Promise<void> {
    const { id: expertId } = req.params;
    const { month, year } = req.body;

    if (!validateObjectId(expertId)) {
        res.status(400).json({ message: 'Invalid expert ID format' });
        return;
    }
    if (
        typeof month !== 'number' || typeof year !== 'number' ||
        month < 1 || month > 12 || year < 2000
    ) {
        res.status(400).json({ message: 'Invalid month or year' });
        return;
    }
    const periodStart = new Date(year, month - 1, 1);
    const periodEnd = new Date(year, month, 0, 23, 59, 59, 999);

    const now = new Date();
    if (periodStart > now) {
        res.status(400).json({ message: 'Cannot request future tax reports' });
        return;
    }

    try {
        const report = await taxReportModel.findOne({ expertId, periodStart: { $gte: periodStart }, periodEnd: { $lte: periodEnd } });

        if (!report) {
            res.status(404).json({ message: 'No tax report found for the requested month or year' });
            return;
        }
        await sendTaxReportPdf(report, res, `tax-report-${expertId}-${year}-${month}.pdf`);

    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
}