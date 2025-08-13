import OpenAI from 'openai';
import { config } from 'dotenv';
import { getTextFromResume } from '../utils/pdfExtractor';


//AI פונקציה לחיבור עתידני ל 
export async function aiService(newExpert: any): Promise<{ passed: boolean, message: string }> {
    config();

    const openai = new OpenAI({ apiKey: process.env.AI_API_KEY });

    const questions = [
        `His first name is ${newExpert.firstName}`,
        `His last name is ${newExpert.lastName}`,
        "Did he have any diploma?",
        "Does he know English well?"
    ];

    const texts = await getTextFromResume(newExpert.documents);

    const prompt = `Resume Text: ${texts.join('\n\n')}
        Answer the following questions with "Yes" or "No":
        ${questions.join('\n')}`;

    try {
        const response = await openai.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.2,
        });

        const answer = response.choices[0].message.content || '';

        if (answer.toLowerCase().includes('yes')) {
            return { passed: true, message: "Verification successful." };
        } else {
            return { passed: false, message: "Verification failed." };
        }
    } catch (error) {
        return { passed: false, message: "Error during AI verification." };
    }
}
