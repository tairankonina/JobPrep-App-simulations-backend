import { Schema, model } from "mongoose";
import Joi from 'joi';


const simulationCategorySchema = new Schema({
    name: { type: String, required: true, unique: true },
});

export const simulationCategory = model("simulationCategory", simulationCategorySchema);

const simulationCategoryJoiSchema = Joi.object({
    name: Joi.string().required().messages({
        'string.base': 'Name must be a string.',
        'any.required': 'Name is required.',
    })
});

export { simulationCategoryJoiSchema };