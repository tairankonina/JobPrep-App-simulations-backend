import e, { Router } from "express";
import { getCategoryById, getCategoryByName, getAllCategories } from "../controllers/simulationCategory";   

const simulationCategoryRouter = Router();  

simulationCategoryRouter.get('/getCategoryById/:id', getCategoryById);
simulationCategoryRouter.get('/getCategoryByName/:name', getCategoryByName);
simulationCategoryRouter.get('/getAllCategories', getAllCategories);

export default simulationCategoryRouter;