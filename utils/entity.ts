import { Types } from "mongoose";
import { expertModel } from "../models/expert";
import { userModel } from "../models/user";
import { orderedSimulationModel } from "../models/orderedSimulation";
import jwt from "jsonwebtoken";

type DecodedToken = {
  userId: string;
  role?: 'admin' | 'user';
};



//של משתמש ומחזירה אם הוא מומחה או מועמדid מקבלת   
//null אם אין משתמש כזה מחזירה   
export async function findEntityById(id: string): Promise<{ entity: any; entityType: 'user' | 'expert' } | null> {
  if (!Types.ObjectId.isValid(id)) return null;

  if (await userModel.exists({ _id: id })) {
    const entity = await userModel.findById(id);
    if (entity) return { entity, entityType: 'user' };
  }

  const expert = await expertModel.findById(id);
  if (expert) return { entity: expert, entityType: 'expert' };

  return null;
}


// מקבלת טוקן ומחזירה מידע על ישות (מומחה או מועמד) מהטוקן
export function getEntityInfoFromToken(token: string): { entityId: string; entityType: 'user' | 'expert'; role?: 'admin' | 'user'; } {
  const decoded = jwt.verify(token, process.env.SECRET_KEY!) as DecodedToken;

  const entityType = decoded.role ? 'user' : 'expert';
  return {
    entityId: decoded.userId,
    entityType,
    role: decoded.role,
  };
}

// בודקת אם יש ישות (מומחה או מועמד) עם entityId בתוך סימולציה עם simulationId
export async function isEntityInSimulation(simulationId: string, entityId: string): Promise<boolean> {
  console.log('Checking simulationId and entityId validity...');
  if (!Types.ObjectId.isValid(simulationId) || !Types.ObjectId.isValid(entityId)) {
    console.log('Invalid ObjectId:', { simulationId, entityId });
    return false;
  }

  const simObjectId = new Types.ObjectId(simulationId);
  const entityObjectId = new Types.ObjectId(entityId);

  console.log('Searching simulation with:', { simObjectId, entityObjectId });

  const simulation = await orderedSimulationModel.findOne({
    _id: simObjectId,
    $or: [{ expertId: entityObjectId }, { userId: entityObjectId }]
  });

  console.log('Simulation found:', !!simulation);

  return !!simulation;
}
