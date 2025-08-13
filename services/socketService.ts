import { Server as SocketIOServer } from "socket.io";
import { chatRoomModel } from "../models/chatRoom";

let ioInstance: SocketIOServer | null = null;

export function setSocketInstance(io: SocketIOServer) {
    ioInstance = io;

    io.on('connection', (socket) => {
        socket.on('joinSimulation', async ({ simulationId, entityId, isExpert }) => {
            try {
                await startChatSession(simulationId, entityId, isExpert);
                socket.data.simulationId = simulationId;
                socket.data.entityId = entityId;
                socket.data.isExpert = isExpert;
                socket.join(simulationId);
            } catch (err) {
                socket.emit('errorMessage', { message: "Failed to join simulation chat" });
            }
        });
        socket.on('getHistory', async ({ simulationId }) => {
            try {
                const messages = await getChatHistory(simulationId);
                socket.emit('history', messages);
            } catch (err) {
                socket.emit('errorMessage', { message: "Failed to fetch chat history" });
            }
        });
        socket.on('sendMessage', async ({ simulationId, senderId, senderType, content }) => {
            try {
                await sendChatMessage(simulationId, senderId, senderType, content);
            } catch (err) {
                socket.emit('errorMessage', { message: err || "Failed to send message" });
            }
        });
        socket.on('sendStatusUpdate', ({ simulationId, senderId, senderType, status }) => {
            ioInstance?.to(simulationId).emit('statusUpdate', { senderId, senderType, status });
        });
        socket.on('disconnect', async () => {
            const { simulationId, entityId, isExpert } = socket.data;
            if (simulationId && entityId && typeof isExpert === 'boolean') {
                try {
                    await endChatSession(simulationId, entityId, isExpert);
                } catch (err) {
                    console.error("Error ending simulation chat session:", err);
                }
            }
        });

    });
}


//מתחיל או מצטרף לחדר צ'אט של סימולציה ומעדכן את הנתונים בדאטה
export async function startChatSession(simulationId: string, entityId: string, isExpert: boolean): Promise<void> {
    if (!ioInstance) {
        throw new Error("Socket.IO instance not initialized");
    }
    const filter = { simulationId };
    const update: any = {};
    if (isExpert) {
        update.$set = { expertId: entityId, expertConnected: true };
    } else {
        update.$set = { userId: entityId, userConnected: true };
    }
    await chatRoomModel.updateOne(filter, update, { upsert: true });
    ioInstance.to(simulationId).emit("systemMessage", {message: "A new participant has joined the simulation chat.",simulationId,sender: entityId,timestamp: new Date(),});
}



// פונקציה לעדכון סטטוס ללא פעיל'
export async function endChatSession(simulationId: string, entityId: string, isExpert: boolean): Promise<void> {
    if (!ioInstance) {
        throw new Error("Socket.IO instance not initialized");
    }
    const filter = { simulationId };
    const update: any = {};
    if (isExpert) {
        update.$set = { expertConnected: false };
    } else {
        update.$set = { userConnected: false };
    }
    const result = await chatRoomModel.updateOne(filter, update);

    if (result.modifiedCount > 0) {
        ioInstance.to(simulationId).emit("systemMessage", { message: "A participant has left the simulation chat.", simulationId, sender: entityId, timestamp: new Date(), });
    }
}



//מחזיר את כל ההודעות הקיימות בצא'ט לפי מזהה סימולציה
export async function getChatHistory(simulationId: string) {
    const chatRoom = await chatRoomModel.findOne({ simulationId }, { messages: 1 }).lean();
    if (!chatRoom) return [];
    return chatRoom.messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        .map(msg => ({ senderId: msg.senderId, senderType: msg.senderType, content: msg.content, timestamp: msg.timestamp, }));
}


//שולח הודעת לצא'ט מסוים
export async function sendChatMessage(simulationId: string, senderId: string, senderType: string, content: string) {
    if (!ioInstance) {
        throw new Error("Socket.IO instance not initialized");
    }
    const chatRoom = await chatRoomModel.findOne({ simulationId });
    if (!chatRoom) {
        throw new Error("Chat room not found");
    }
    const isSenderAuthorized =
        (senderType === 'expert' && chatRoom.expertId?.toString() === senderId) ||
        (senderType === 'user' && chatRoom.userId?.toString() === senderId) ||
        (senderType === 'admin'); // מנהל תמיד מאושר לשלוח

    if (!isSenderAuthorized) {
        throw new Error("Unauthorized sender for this simulation chat");
    }
    const message = { senderId, senderType, content, timestamp: new Date() };
    chatRoom.messages.push(message);
    await chatRoom.save();
    ioInstance.to(simulationId).emit('chatMessage', message);
}
