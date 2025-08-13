import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Response } from 'express';
import { expertModel } from '../models/expert';

// פונקציה שמחזירה דיווח מס מסודר ב-PDF עבור דוח חודשי
export async function sendTaxReportPdf(report: any, res: Response, fileName = 'tax-report.pdf') {
    try {
        const expert = await expertModel.findById(report.expertId);
        const expertName = expert ? `${expert.firstName} ${expert.lastName}` : 'Unknown Expert';

        const formatDate = (d: string | Date) =>
            new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        const periodStart = formatDate(report.periodStart);
        const periodEnd = formatDate(report.periodEnd);
        const createdAt = formatDate(report.createdAt);

        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([595, 842]);
        const [fontRegular, fontBold] = await Promise.all([
            pdfDoc.embedFont(StandardFonts.Helvetica),
            pdfDoc.embedFont(StandardFonts.HelveticaBold),
        ]);

        const colors = {
            black: rgb(0, 0, 0),
            darkGrey: rgb(0.25, 0.25, 0.25),
            lightGrey: rgb(0.96, 0.96, 0.96),
            mediumGrey: rgb(0.85, 0.85, 0.85),
            primaryOrange: rgb(244 / 255, 67 / 255, 54 / 255), // #f44336
            lightOrange: rgb(1, 0.92, 0.9), // בהיר לכתום
            white: rgb(1, 1, 1),
        };

        const { width, height } = page.getSize();
        const marginLeft = 50;
        const marginRight = width - marginLeft;
        let y = height - 90;

        const drawText = (
            text: string,
            x: number,
            y: number,
            size = 12,
            font = fontRegular,
            color = colors.black
        ) => page.drawText(text, { x, y, size, font, color });

        const drawLine = (
            x1: number,
            y1: number,
            x2: number,
            y2: number,
            thickness = 0.5,
            color = colors.mediumGrey
        ) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness, color });

        page.drawRectangle({ x: 0, y, width, height: 90, color: colors.primaryOrange });
        drawText('TAX REPORT', marginLeft, height - 60, 32, fontBold, colors.white);

        y = height - 250;
        const infoBoxHeight = 100;
        page.drawRectangle({
            x: marginLeft,
            y: y - 20,
            width: marginRight - marginLeft,
            height: infoBoxHeight,
            color: colors.lightOrange,
            borderColor: colors.mediumGrey,
            borderWidth: 0.5,
        });

        let currentY = y + infoBoxHeight - 50;
        [
            ['Expert:', expertName, 100],
            ['Period:', `${periodStart} - ${periodEnd}`, 100],
            ['Report Generated:', createdAt, 140],
        ].forEach(([label, val, valX]) => {
            drawText(label as string, marginLeft + 15, currentY, 13, fontBold, colors.darkGrey);
            drawText(val as string, marginLeft + Number(valX), currentY, 13, fontRegular, colors.black);
            currentY -= 30;
        });

        y -= infoBoxHeight + 50;
        const col1Width = 180;
        const rows = [
            ['Invoice Number', report.invoiceNumber],
            ['Net Amount', `$${report.netAmount.toFixed(2)}`],
            ['Commission Amount', `$${report.commissionAmount.toFixed(2)}`],
            ['Tax Amount', `$${report.taxAmount.toFixed(2)}`],
            ['Total After Fee', `$${report.totalAfterFee.toFixed(2)}`],
            ['Status', report.status],
        ];
        const rowHeight = 32;

        page.drawRectangle({ x: marginLeft, y, width: marginRight - marginLeft, height: rowHeight, color: colors.primaryOrange });
        drawText('Description', marginLeft + 15, y + 10, 14, fontBold, colors.white);
        drawText('Value', marginLeft + col1Width + 15, y + 10, 14, fontBold, colors.white);

        y -= rowHeight;
        rows.forEach(([desc, val], i) => {
            if (i % 2 === 0)
                page.drawRectangle({ x: marginLeft, y, width: marginRight - marginLeft, height: rowHeight, color: colors.lightGrey });

            drawText(desc, marginLeft + 15, y + 10, 13, fontRegular, colors.black);
            drawText(val, marginLeft + col1Width + 15, y + 10, 13, fontRegular, colors.black);
            drawLine(marginLeft, y, marginRight, y);
            y -= rowHeight;
        });

        const topY = y + rowHeight * (rows.length + 1);
        [marginLeft, marginLeft + col1Width, marginRight].forEach(x => drawLine(x, topY, x, y + rowHeight));
        drawLine(marginLeft, y + rowHeight, marginRight, y + rowHeight);

        y -= 60;
        drawLine(marginLeft, 70, marginRight, 70);
        const footer = 'This report summarizes commissions, payments, and earnings for experts.';
        drawText(
            footer,
            width / 2 - fontRegular.widthOfTextAtSize(footer, 10) / 2,
            50,
            10,
            fontRegular,
            colors.darkGrey
        );

        const pdfBytes = await pdfDoc.save();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename=${fileName}`);
        res.send(Buffer.from(pdfBytes));
    } catch (error) {
        console.error('Error creating PDF:', error);
        res.status(500).send('Error creating PDF');
    }
}
