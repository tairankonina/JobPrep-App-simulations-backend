
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { isEntityInSimulation, findEntityById, getEntityInfoFromToken } from '../utils/entity';
import { getChatHistory, startChatSession } from '../services/socketService';



/**
 * בודק גישת צ'אט לסימולציה ומחזיר את היסטוריית הצ'אט.
 * הפונקציה מאמתת טוקן, בודקת הרשאות, ופותחת סשן צ'אט לפי הצורך
 * @param req.params של סימולציה id
 * @param req.headers.authorization טוקן גישה 
 * @param res message הודעת שגיאה או הצלחה
 * @returns Promise<void>
 */
export async function validateChatAccess(req: Request, res: Response): Promise<void> {
  const { simulationId } = req.params;
  const authHeader = req.headers.authorization;

  if (!simulationId || !authHeader?.startsWith('Bearer ')) {
    res.status(400).json({ message: "simulationId and token are required in params and header" });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const { entityId, entityType, role } = getEntityInfoFromToken(token);
    const isAdmin = role === 'admin';

    if (!isAdmin) {
      const isAuthorized = await isEntityInSimulation(simulationId, entityId);
      if (!isAuthorized) {
        res.status(403).json({ message: "You are not authorized to join this chat." });
        return;
      }
    }

    const isExpert = entityType === 'expert';

    try {
      await startChatSession(simulationId, entityId, isExpert);
    } catch (e) {
      console.error("Failed to start chat session:", e);
    }

    const messages = await getChatHistory(simulationId);
    res.status(200).json({ messages });

  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
}
