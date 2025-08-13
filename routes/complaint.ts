import { Router, Request, Response, NextFunction } from "express";
import { addMessageToComplaint, createComplaint, updateComplaintStatus, getComplaints } from "../controllers/complaint";
import {  uploadComplaintImages } from "../middlewares/uploadMiddleware";
import { isUserIn } from "../middlewares/isUserIn";

const router = Router();


type RouteHandler = (req: Request, res: Response, next: NextFunction) => void;

router.get("/", isUserIn, getComplaints as RouteHandler);
router.post("/", uploadComplaintImages, createComplaint as RouteHandler);
router.post("/:complaintId/messages", addMessageToComplaint as RouteHandler);
router.patch("/:complaintId/status", updateComplaintStatus as RouteHandler);

export default router;
