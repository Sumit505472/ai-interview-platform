import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  startHrInterviewController,
  submitHRAnswerController,
} from "../controllers/interview.controller.js";

const router = express.Router();

router.post("/hr/start", authMiddleware, startHrInterviewController);
router.post("/:id/answer", authMiddleware, submitHRAnswerController);

export default router;
