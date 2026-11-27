import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  advanceHRInterviewController,
  getHRInterviewStateController,
  startHrInterviewController,
  submitHRAnswerController,
} from "../controllers/interview.controller.js";

const router = express.Router();

router.post("/hr/start", authMiddleware, startHrInterviewController);
router.post("/:id/answer", authMiddleware, submitHRAnswerController);
router.post("/:id/next", authMiddleware, advanceHRInterviewController);
router.get("/:id", authMiddleware, getHRInterviewStateController);

export default router;
