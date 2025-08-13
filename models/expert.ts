import { Schema, model } from 'mongoose';
import Joi from 'joi';
import { simulationCategory } from './simulationCategory';
import { paymentDetailsSchema } from './paymentDetails';
import { Document } from 'mongoose';


const expertSchema = new Schema({
    profilPicture: { type: String },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    activity: { type: Boolean, default: false },
    password: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    linkedinUrl: { type: String },
    professionalFields: [{ type: String }],
    documents: { type: [String] },
    documentsUsageApproved: { type: Boolean, default: false },
    availability: [{
        date: { type: Date, required: true },
        availableHours: [{
            type: String,
            required: true,
            match: /^([01]?\d|2[0-3]):([0-5]\d)\s*-\s*([01]?\d|2[0-3]):([0-5]\d)$/
        }],
        _id: false
    }],
  
    yearsOfExperience: { type: Number, min: 0, default: 0 },
    createdAt: { type: Date, default: Date.now },
    avgRate: { type: Number, min: 0, max: 5, default: 0 },
    isVisibleToCandidates: {
        type: Boolean,
        default: false,
        validate: {
            validator: function (this: any, value: boolean) {

                if (this.isNew && value === true) {
                    return false;
                }
                return true;
            },
            message: 'isVisibleToCandidates cannot be true for new users.'
        }
    },
    paymentDetails: {
        type: paymentDetailsSchema,
    },
    autoMessage: {
        noAvailability: {
            enabled: { type: Boolean, default: false },
            message: { type: String, default: '' }
        },
        beforeSimulation: {
            enabled: { type: Boolean, default: false },
            message: { type: String, default: '' }
        },
        technicalUpdate: {
            enabled: { type: Boolean, default: false },
            message: { type: String, default: '' }
        }
    },
    simulation: [{ type: Schema.Types.ObjectId, ref: "Simulation" }],
    payments: [{ type: Schema.Types.ObjectId, ref: 'Payment' }],
    taxReports: [{ type: Schema.Types.ObjectId, ref: 'TaxReport' }],
});

export const expertModel = model('Expert', expertSchema);



export const isVisibleToCandidatesSchema = Joi.object({
    isVisibleToCandidates: Joi.boolean().required().messages({
        'boolean.base': 'isVisibleToCandidates must be a boolean.',
        'any.required': 'isVisibleToCandidates is required.'
    })
});

export const validateIsVisibleToCandidates = (data: any) => {
    return isVisibleToCandidatesSchema.validate(data, { abortEarly: false });
};

const availabilityJoiSchema = Joi.array().items(
    Joi.object({
        date: Joi.alternatives().try(Joi.date(), Joi.string().isoDate()).required().messages({
            'date.base': 'Availability date must be a valid date.',
            'string.isoDate': 'Availability date must be in ISO 8601 format.',
            'any.required': 'Availability date is required.'
        }),
        availableHours: Joi.array().items(Joi.string().pattern(/^([01]?\d|2[0-3]):([0-5]\d) - ([01]?\d|2[0-3]):([0-5]\d)$/)).required().messages({
            'array.base': 'Available hours must be an array of strings.',
            'string.pattern.base': 'Available hours must be in HH:mm - HH:mm format (24-hour).',
            'any.required': 'Available hours are required.'
        }),
    })
).messages({
    'array.base': 'Availability must be an array.'
});


const recurringAvailabilityJoiSchema = Joi.array().items(
    Joi.object({
        dayOfWeek: Joi.number().min(0).max(6).required().messages({
            'number.base': 'Day of week must be a number.',
            'number.min': 'Day of week must be between 0 (Sunday) and 6 (Saturday).',
            'number.max': 'Day of week must be between 0 (Sunday) and 6 (Saturday).',
            'any.required': 'Day of week is required.'
        }),
        availableHours: Joi.array().items(
            Joi.string().pattern(/^([01]?\d|2[0-3]):([0-5]\d) - ([01]?\d|2[0-3]):([0-5]\d)$/)
        ).required().messages({
            'array.base': 'Available hours must be an array of time ranges.',
            'string.pattern.base': 'Available hours must be in HH:mm - HH:mm format (24-hour).',
            'any.required': 'Available hours are required.'
        }),
    })
);


export const validateAvailability = (availability: any) => {
    return availabilityJoiSchema.validate(availability, { abortEarly: false });
};

const expertJoiSchema = Joi.object({
    profilPicture: Joi.string().optional().messages({
        'string.base': 'Profile picture must be a string.'
    }),
    firstName: Joi.string().required().messages({
        'string.base': 'First name must be a string.',
        'any.required': 'First name is required.'
    }),
    lastName: Joi.string().required().messages({
        'string.base': 'Last name must be a string.',
        'any.required': 'Last name is required.'
    }),
    password: Joi.string()
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number.')
        .required()
        .messages({
            'string.base': 'Password must be a string.',
            'any.required': 'Password is required.',
            'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, and one number.'
        }),
    email: Joi.string().email().required().messages({
        'string.base': 'Email must be a string.',
        'string.email': 'Email must be a valid email address.',
        'any.required': 'Email is required.'
    }),
    yearsOfExperience: Joi.number().min(0).required().messages({
        'number.base': 'Years of experience must be a number.',
        'number.min': 'Years of experience cannot be less than 0.',
        'any.required': 'Years of experience is required.'
    }),
    linkedinUrl: Joi.string().uri().optional().messages({
        'string.uri': 'LinkedIn URL must be a valid URL.'
    }),
    professionalFields: Joi.array().items(Joi.string().regex(/^[0-9a-fA-F]{24}$/).custom(async (value, helpers) => {
        const category = await simulationCategory.findById(value);
        if (!category) {
            return helpers.message({ custom: `Category with ID ${value} does not exist.` });
        }
        return value;
    })).required().messages({
        'array.base': 'Professional fields must be an array of strings (ObjectIds).',
        'any.required': 'Professional fields are required.'
    }),
    documents: Joi.array().items(Joi.string()).optional().messages({
        'array.base': 'Documents must be an array of strings.'
    }),
    documentsUsageApproved: Joi.boolean().optional().messages({
        'boolean.base': 'documentsUsageApproved must be a boolean value.'
    }),
    availability: availabilityJoiSchema.required(),
    avgRate: Joi.number().min(0).max(5).optional().messages({
        'number.base': 'Average rating must be a number.',
        'number.min': 'Average rating cannot be less than 0.',
        'number.max': 'Average rating cannot be more than 5.',
        'any.required': 'Average rating is required.'
    }),
});


export const validateExpert = (data: any) => {
    return expertJoiSchema.validate(data, { abortEarly: false });
};

const autoMessageJoiSchema = Joi.object({

    type: Joi.string().valid('noAvailability', 'beforeSimulation', 'technicalUpdate').required().messages({
        'any.required': 'Type is required.',
        'any.only': 'Invalid type.'
    }),
    message: Joi.string().allow(null).optional().messages({
        'any.required': 'Message is required.'
    }),
    enabled: Joi.boolean().required().messages({
        'boolean.base': 'Enabled must be a boolean.',
        'any.required': 'Enabled is required.'

    })
});

export const validateAutoMessage = (autoMessage: any) => {
    return autoMessageJoiSchema.validate(autoMessage, { abortEarly: false });
};


