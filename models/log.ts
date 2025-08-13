import { Schema, model } from 'mongoose';
import Joi from 'joi';
import { validateObjectId } from '../utils/validators';

const logSchema = new Schema({
    action: { type: String, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    entityType: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    details: { type: String, required: true },
});

export const logModel = model('Log', logSchema);

const logJoiSchema = Joi.object({
    action: Joi.string().required().messages({
        'string.base': 'Action must be a string.',
        'any.required': 'Action is required.',
    }),
    entityId: Joi.string().custom(validateObjectId, 'ObjectId validation').required().messages({
        'string.base': 'entityId must be a string.',
        'any.required': 'entityId is required.',
        'any.invalid': 'entityId must be a valid ObjectId.'
    }),
    entityType: Joi.string().required().messages({
        'string.base': 'Entity Type must be a string.',
        'any.required': 'Entity Type is required.',
    }),
    timestamp: Joi.date().optional().messages({
        'date.base': 'Timestamp must be a valid date.',
    }),
    details: Joi.string().required().messages({
        'string.base': 'Details must be a string.',
        'any.required': 'Details are required.',
    }),
});

export const validateLog = (data: any) => {
    return logJoiSchema.validate(data, { abortEarly: false });
};
