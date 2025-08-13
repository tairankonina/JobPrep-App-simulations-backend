import { Schema, model } from 'mongoose';
import Joi from 'joi';
import { validateObjectId } from '../utils/validators';

const simulationSchema = new Schema({
    expertId: { type: Schema.Types.ObjectId, ref: "Expert", required: true },
    professionalField: { type: Schema.Types.ObjectId, ref: 'simulationCategory', required: true },
    pricing: {
        30: { type: Number, required: true },
        45: { type: Number, required: true },
        60: { type: Number, required: true },
    },
    avgRate: { type: Number, min: 0, max: 5, default: 0 },
});
export const simulationModel = model('Simulation', simulationSchema);

const simulationJoiSchema = Joi.object({
    expertId: Joi.string().custom(validateObjectId, 'ObjectId validation').required().messages({
        'string.base': 'expertId must be a string.',
        'any.required': 'expertId is required.',
        'any.invalid': 'expertId must be a valid ObjectId.'
    }),
    professionalField: Joi.string().custom(validateObjectId, 'ObjectId validation').required().messages({
        'string.base': 'professionalField must be a string.',
        'any.required': 'professionalField is required.',
        'any.invalid': 'professionalField must be a valid ObjectId.'
    }),
    pricing: Joi.object({
        30: Joi.number().required().messages({
            'number.base': 'Pricing for 30 minutes must be a number.',
            'any.required': 'Pricing for 30 minutes is required.'
        }),
        45: Joi.number().required().messages({
            'number.base': 'Pricing for 45 minutes must be a number.',
            'any.required': 'Pricing for 45 minutes is required.'
        }),
        60: Joi.number().required().messages({
            'number.base': 'Pricing for 60 minutes must be a number.',
            'any.required': 'Pricing for 60 minutes is required.'
        }),
    }).required().messages({
        'object.base': 'Pricing must be an object.',
        'any.required': 'Pricing is required.'
    }),
    avgRate: Joi.number().min(0).max(5).optional().messages({
        'number.base': 'avgRate must be a number.',
        'number.min': 'avgRate must be at least 0.',
        'number.max': 'avgRate must be at most 5.',
    }),
});

export const validateSimulation = (data: any) => {
    return simulationJoiSchema.validate(data, { abortEarly: false });
};