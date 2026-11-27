import express from "express";
import authMiddleware from "../middleware/auth.middleware.js";
import {
  advanceHRInterviewController,
  getInterviewReportController,
  getInterviewHistoryController,
  getHRInterviewStateController,
  startHrInterviewController,
  submitHRAnswerController,
} from "../controllers/interview.controller.js";

const router = express.Router();

router.post("/hr/start", authMiddleware, startHrInterviewController);
router.post("/:id/answer", authMiddleware, submitHRAnswerController);
router.post("/:id/next", authMiddleware, advanceHRInterviewController);
// Keep the literal /history route before /:id so Express does not treat it as an ID.
router.get("/history", authMiddleware, getInterviewHistoryController);
router.get("/:id/report", authMiddleware, getInterviewReportController);
router.get("/:id", authMiddleware, getHRInterviewStateController);

export default router;
