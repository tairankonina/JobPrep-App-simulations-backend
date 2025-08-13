import { simulationCategory } from "../models/simulationCategory";

export async function getCategoryNameById(categoryId: string): Promise<string> {
    
    const category = await simulationCategory.findById(categoryId);
    if (!category) {
        throw new Error('Category not found');
    }
    return category.name;
}