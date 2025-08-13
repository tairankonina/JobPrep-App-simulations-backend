import mongoose from 'mongoose';
import Joi from 'joi';
import { validateObjectId } from '../utils/validators';

const TaxReportSchema = new mongoose.Schema({
    expertId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Expert' },
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    netAmount: { type: Number, required: true },
    commissionAmount: { type: Number, required: true },
    taxAmount: { type: Number, required: true },
    totalAfterFee: { type: Number, required: true },
    invoiceNumber: { type: String, required: true, unique: true },
    status: { type: String, enum: ['issued', 'pending', 'cancelled'], required: true },
    paymentDetails: {
        method: String,
        paidAt: Date,
        transactionId: String,
    },
    createdAt: { type: Date, default: Date.now },
});

const taxReportModel = mongoose.model('TaxReport', TaxReportSchema);

const validateTaxReport = (data: any) => {
    const schema = Joi.object({
        expertId: Joi.string().custom((value, helpers) => {
            if (!validateObjectId(value)) return helpers.error('any.invalid');
            return value;
        }).required(),

        periodStart: Joi.date().required(),
        periodEnd: Joi.date().greater(Joi.ref('periodStart')).required(),
        netAmount: Joi.number().min(0).required(),
        commissionAmount: Joi.number().min(0).required(),
        taxAmount: Joi.number().min(0).required(),
        totalAfterFee: Joi.number().min(0).required(),
        invoiceNumber: Joi.string().required(),
        status: Joi.string().valid('issued', 'pending', 'cancelled').required(),
        paymentDetails: Joi.object({
            method: Joi.string().optional(),
            paidAt: Joi.date().optional(),
            transactionId: Joi.string().optional(),
        }).optional(),
        createdAt: Joi.date().optional(),
    });
    return schema.validate(data);
};

export { taxReportModel, validateTaxReport };
