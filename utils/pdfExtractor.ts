import { pdfToText } from 'pdf-ts';

//פונקציה להוצאה של תוכן קובץ/קובציי קורות החיים 
//למערך של טקסטים pfd-מ
//AI -לשימוש עתידני ב
export async function getTextFromResume(files: Express.Multer.File[]): Promise<string[]> {
    const texts: string[] = [];
    for (const file of files) {
        try {
            const fileBuffer = file.buffer;

            const text = await pdfToText(fileBuffer);
            texts.push(text);
        } catch (error) {
            console.error(`Error processing file: ${error}`);
            texts.push('');
        }
    }

    return texts;

}
