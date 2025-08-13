import { Schema, model } from 'mongoose';
import Joi from 'joi';

const simulationMailReminderSchema = new Schema({
    simulationId: { type: Schema.Types.ObjectId, ref: 'Simulation', required: true },
    userEmail: { type: String, required: true },
    expertEmail: { type: String, required: true },
    sendAt: { type: Date, required: true },
    sent: { type: Boolean, default: false },
    link: { type: String }
},);

export const simulationMailReminderModel = model('SimulationMailReminder', simulationMailReminderSchema);

const simulationMailReminderJoiSchema = Joi.object({
    simulationId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required().messages({
        'string.pattern.base': 'simulationId must be a valid ObjectId.',
        'any.required': 'simulationId is required.'
    }),
    userEmail: Joi.string().email().required().messages({
        'string.base': 'userEmail must be a string.',
        'string.email': 'userEmail must be a valid email.',
        'any.required': 'userEmail is required.'
    }),
    expertEmail: Joi.string().email().required().messages({
        'string.base': 'expertEmail must be a string.',
        'string.email': 'expertEmail must be a valid email.',
        'any.required': 'expertEmail is required.'
    }),
    sendAt: Joi.date().required().messages({
        'date.base': 'sendAt must be a valid date.',
        'any.required': 'sendAt is required.'
    }),

    sent: Joi.boolean().optional().messages({
        'boolean.base': 'sent must be a boolean.'
    })

});

export const validateSimulationMailReminder = (data: any) => {
    return simulationMailReminderJoiSchema.validate(data, { abortEarly: false });
};
