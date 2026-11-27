import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import { startHrInterviewController } from "../controllers/interview.controller.js";

const router = express.Router();

router.post("/hr/start", authMiddleware, startHrInterviewController);

export default router;
