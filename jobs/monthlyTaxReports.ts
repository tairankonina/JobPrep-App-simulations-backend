import { expertPaymentModel } from '../models/expertPayment';
import { taxReportModel } from '../models/taxReport';
import { expertModel } from '../models/expert';
import cron from 'node-cron';
import { v4 as uuidv4 } from 'uuid';

// מחזיר את טווח התאריכים של החודש הקודם
function getPreviousMonthRange(): { periodStart: Date; periodEnd: Date } {
  const now = new Date();
  const firstDayThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDayLastMonth = new Date(firstDayThisMonth.getTime() - 1);
  const periodEnd = new Date(lastDayLastMonth.setHours(23, 59, 59, 999));
  const periodStart = new Date(periodEnd.getFullYear(), periodEnd.getMonth(), 1);
  return { periodStart, periodEnd };
}

// ייצור דוחות מס לחודש הקודם
export async function generateMonthlyTaxReports() {
  const { periodStart, periodEnd } = getPreviousMonthRange();
  const experts = await expertModel.find();

  for (const expert of experts) {
    const payments = await expertPaymentModel.find({
      expertId: expert._id,
      paidAt: { $gte: periodStart, $lte: periodEnd },
    });

    if (payments.length === 0) continue;

    const totalBeforeFee = payments.reduce((sum, p) => sum + p.amount, 0);
    const commissionAmount = totalBeforeFee * 0.15;
    const taxAmount = totalBeforeFee * 0.12;
    const netAmount = totalBeforeFee - commissionAmount - taxAmount;
    const totalAfterFee = totalBeforeFee;

    await taxReportModel.create({ expertId: expert._id, periodStart, periodEnd, netAmount, commissionAmount, taxAmount, totalAfterFee, invoiceNumber: `INV-${uuidv4()}`, status: 'pending', paymentDetails: {}, });
  }

  console.log('Monthly tax reports generated');
}


cron.schedule('0 1 1 * *', async () => {
  try {
    console.log('Generating monthly tax reports...');
    await generateMonthlyTaxReports();
  } catch (error) {
    console.error('Failed to generate tax reports:', error);
  }
});
