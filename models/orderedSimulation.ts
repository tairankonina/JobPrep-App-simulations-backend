import Joi from "joi";
import { Schema, model } from "mongoose";

const orderedSimulationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  expertId: { type: Schema.Types.ObjectId, ref: "Expert", required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  duration: { type: Number, required: true },
  date: { type: Date, required: true },
  categoryId: { type: Schema.Types.ObjectId, ref: "SimulationCategory", required: true },
  rating: { type: Number, min: 1, max: 5 },
  comment: { type: String, maxlength: 20 },
  feedbackComments: [{
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    message: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now }
  }],
  status: {
    type: String,
    enum: ["completed", "cancelled", "in-progress", "failed", "scheduled","approved"],
    required: true,
    default: "scheduled"
  },
  issueDescription: { type: String, maxlength: 500 },
  issueReported: { type: Boolean, default: false },
  issueType: { type: String, enum: ['technical', 'behavioral'] },
  issueStatus: { type: String, enum: ['pending', 'in_progress', 'resolved'], default: 'pending' },
  logs: [{
    message: { type: String, required: true },
    timestamp: { type: Date, default: Date.now }
  }],
  simulation: { type: Schema.Types.ObjectId, ref: "Simulation", required: true },
originalSimulationId: { type: Schema.Types.ObjectId, ref: "orderedSimulation", required: false },
duplicateDate: { type: Date, default: Date.now },

});

export const orderedSimulationModel = model("orderedSimulation", orderedSimulationSchema);

const orderedSimulationJoiSchema = Joi.object({
  userId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  expertId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  startTime: Joi.string().pattern(/^(0[0-9]|1[0-9]|2[0-3]):([0-5][0-9])$/).required(),
  endTime: Joi.string().pattern(/^(0[0-9]|1[0-9]|2[0-3]):([0-5][0-9])$/)
    .required()
    .custom((value, helpers) => {
      const startTime = helpers.state.ancestors[0].startTime;
      const toMinutes = (time: string): number => {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
      };
      if (toMinutes(startTime) >= toMinutes(value)) {
        return helpers.error('any.invalid', { message: 'End time must be after start time' });
      }
      return value;
    }),
  duration: Joi.number().positive().required(),
  date: Joi.date().required(),
  categoryId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
  status: Joi.string().valid("completed", "cancelled", "in-progress", "failed", "scheduled","approved").required(),
  simulation: Joi.string().required(),



  originalSimulationId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  duplicateDate: Joi.date().optional(),
});

export const validateOrderedSimulation = (data: any) => {
  return orderedSimulationJoiSchema.validate(data, { abortEarly: false });
};

const orderedSimulationRatingSchema = Joi.object({
  rating: Joi.number().min(1).max(5).optional(),
  comment: Joi.string().max(20).optional(),
  feedbackComments: Joi.array().items(
    Joi.object({
      userId: Joi.string().regex(/^[0-9a-fA-F]{24}$/).required(),
      message: Joi.string().max(500).required(),
      createdAt: Joi.date().optional()
    })
  ).optional()
});


export const validateSimulationRating = (data: any) => {
  return orderedSimulationRatingSchema.validate(data, { abortEarly: false });
};

const validIssuse = Joi.object({
  issueDescription: Joi.string().max(500).required()
    .messages({ 'string.max': 'Description cannot exceed 500 characters' }),

  issueType: Joi.string().valid("technical", "behavioral").required()
    .messages({ 'string.base': 'Invalid issue type' }),

  issueStatus: Joi.string().valid("pending", "in_progress", "resolved").required()
    .messages({ 'string.base': 'Invalid issue status' }),
});

export const validateSimulationIssue = (data: any) => {
  return validIssuse.validate(data, { abortEarly: false });
};

