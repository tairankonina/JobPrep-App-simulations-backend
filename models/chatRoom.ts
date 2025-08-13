import mongoose, { Schema, model } from 'mongoose';
import Joi from 'joi';

const messageSchema = new Schema({
  senderId: { type: String, required: true },
  senderType: { type: String, enum: ['user', 'expert', 'admin'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { _id: false });

const chatRoomSchema = new Schema({
  simulationId: { type: String, required: true, unique: true },
  userId: { type: String, validate: {
    validator: (v: string) => mongoose.Types.ObjectId.isValid(v),
    message: 'Invalid userId'
  }},
  expertId: { type: String, validate: {
    validator: (v: string) => mongoose.Types.ObjectId.isValid(v),
    message: 'Invalid expertId'
  }},
  messages: { type: [messageSchema], default: [] },
  userConnected: { type: Boolean, default: false },
  expertConnected: { type: Boolean, default: false },
}, {
  timestamps: true,
});

export const chatRoomModel = model('ChatRoom', chatRoomSchema);

export const validateChatRoomIds = (data: any) => {
  const schema = Joi.object({
    simulationId: Joi.string().required(),
    userId: Joi.string().optional().regex(/^[0-9a-fA-F]{24}$/).messages({
      'string.pattern.base': 'Invalid userId format'
    }),
    expertId: Joi.string().optional().regex(/^[0-9a-fA-F]{24}$/).messages({
      'string.pattern.base': 'Invalid expertId format'
    }),
  });

  return schema.validate(data, { abortEarly: false });
};
