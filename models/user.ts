import Joi from "joi";
import mongoose, { ObjectId } from "mongoose";
import { Schema, model } from "mongoose";
import { validateObjectId } from "../utils/validators";
import { expertModel } from "./expert";

export interface User {
  _id: ObjectId;
  userName: string;
  email: string;
  password_hash?: string;
  phone: string;
  role: string;
  created_at: Date;
  profession?: string;
  description?: string;
  favoriteExperts: mongoose.Types.ObjectId[];
  simulation: [{ type: Schema.Types.ObjectId, ref: "orderedSimulation" }];
  profilPicture?: string;
}

const userSchema = new Schema<User>({
  userName: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password_hash: { type: String, required: true },
  phone: { type: String },
  role: { type: String, default: 'user' },
  created_at: { type: Date, default: Date.now },
  profession: { type: String },
  description: { type: String },
  simulation: [{ type: Schema.Types.ObjectId, ref: "orderedSimulation" }],
  favoriteExperts: [{ type: Schema.Types.ObjectId, ref: 'Expert' }],
  profilPicture: { type: String }
});

export const userModel = model<User>("user", userSchema);


const favoriteExpertsJoiSchema = Joi.array()
  .items(
    Joi.string()
      .custom((id: string, helpers) => {
        if (!validateObjectId(id)) {
          throw new Joi.ValidationError(`Invalid ObjectId: ${id}`, [], {});
        }
        return id;
      })
      .external(async (id: string) => {
        const expert = await expertModel.findById(id);
        if (!expert) {
          throw new Joi.ValidationError(`Expert with ID ${id} does not exist.`, [], {});
        }
      })
  )
  .messages({
    'string.pattern.base': 'Each expert ID must be a valid ObjectId.',
    'array.base': 'favoriteExperts must be an array of ObjectIds.',
    'string.custom': 'Invalid ObjectId format.',
  });

export const validateFavoriteExperts = (data: any) => {
  return favoriteExpertsJoiSchema.validateAsync(data, { abortEarly: false });
};