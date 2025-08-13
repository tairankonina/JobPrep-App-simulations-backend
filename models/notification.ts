import { Schema, model } from 'mongoose';
import Joi from 'joi';

const notificationSchema = new Schema({
    message: { type: String, required: true },
    type: { type: String, enum: ['info', 'warning','success', 'error'], required: true },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    expertId: { type: Schema.Types.ObjectId, ref: 'Expert' }
});

export const NotificationModel = model('Notification', notificationSchema);

const notificationJoiSchema = Joi.object({
    message: Joi.string().required().messages({
        'string.base': 'Message content must be a string.',
        'any.required': 'Message content is required.'
    }),
    type: Joi.string().valid('info', 'warning','success', 'error').required().messages({
        'any.only': 'Type must be either "info" or "warning".',
        'any.required': 'Type is required.'
    }),
    read: Joi.boolean().optional().messages({
        'boolean.base': 'Read must be a boolean value.'
    }),
    createdAt: Joi.date().optional().messages({
        'date.base': 'CreatedAt must be a valid date.'
    }),
    userId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional().messages({
        'string.pattern.base': 'User ID must be a valid ObjectId.'
    }),
    expertId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional().messages({
        'string.pattern.base': 'Expert ID must be a valid ObjectId.'
    })
});

export const validateNotification = (data: any) => {
    return notificationJoiSchema.validate(data, { abortEarly: false });
};
