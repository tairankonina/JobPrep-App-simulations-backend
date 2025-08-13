
import express, { Router, Request, Response, NextFunction } from "express";
import { register, oauthLogin, login } from "../controllers/authController";
import { isUserIn } from "../middlewares/isUserIn";

const authRouter = express.Router();

type RouteHandler = (req: Request, res: Response, next: NextFunction) => void;
authRouter.post("/login", login as RouteHandler);
authRouter.post("/register", register as RouteHandler);
authRouter.post("/oauth", oauthLogin as RouteHandler);

export default authRouter;

