import {
  advanceHRInterview,
  getInterviewReport,
  getHRInterviewState,
  getInterviewHistory,
  getInterviewStats,
  startHrInterview,
  submitHRAnswer,
} from "../services/interview.service.js";

export const startHrInterviewController = async (req, res) => {
  try {
    const { difficulty, totalQuestions, resumeId } = req.body || {};
    const result = await startHrInterview({
      userId: req.user._id,
      difficulty,
      totalQuestions,
      resumeId,
    });

    return res.status(201).json({
      success: true,
      message: "HR interview started",
      interview: {
        _id: result.interview._id,
        type: result.interview.type,
        difficulty: result.interview.difficulty,
        totalQuestions: result.interview.totalQuestions,
        currentQuestionIndex: result.interview.currentQuestionIndex,
        status: result.interview.status,
        startedAt: result.interview.startedAt,
      },
      firstQuestion: {
        _id: result.firstQuestion._id,
        question: result.firstQuestion.question,
        category: result.firstQuestion.category,
        order: result.firstQuestion.order,
        status: result.firstQuestion.status,
      },
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const message = statusCode < 500
      ? error.message
      : statusCode === 502
        ? error.message
        : "Unable to start HR interview";

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const submitHRAnswerController = async (req, res) => {
  try {
    const { questionId, answer } = req.body || {};
    const result = await submitHRAnswer({
      userId: req.user._id,
      interviewId: req.params.id,
      questionId,
      answer,
    });

    return res.status(200).json({
      success: true,
      interviewId: result.interviewId,
      questionId: result.questionId,
      evaluation: result.evaluation,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const message = statusCode < 500 || statusCode === 502
      ? error.message
      : "Unable to submit interview answer";

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const advanceHRInterviewController = async (req, res) => {
  try {
    const result = await advanceHRInterview({
      userId: req.user._id,
      interviewId: req.params.id,
    });

    if (result.completed) {
      return res.status(200).json({
        success: true,
        completed: true,
        interview: result.interview,
        overallScore: result.overallScore,
      });
    }

    return res.status(200).json({
      success: true,
      completed: false,
      interview: result.interview,
      question: result.question,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    const message = statusCode < 500 || statusCode === 502
      ? error.message
      : "Unable to advance the HR interview";

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const getHRInterviewStateController = async (req, res) => {
  try {
    const result = await getHRInterviewState({
      userId: req.user._id,
      interviewId: req.params.id,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: statusCode < 500 ? error.message : "Unable to retrieve interview state",
    });
  }
};

export const getInterviewReportController = async (req, res) => {
  try {
    const result = await getInterviewReport({
      userId: req.user._id,
      interviewId: req.params.id,
    });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: statusCode < 500 ? error.message : "Unable to retrieve interview report",
    });
  }
};

export const getInterviewHistoryController = async (req, res) => {
  try {
    const result = await getInterviewHistory({
      userId: req.user._id,
      query: req.query || {},
    });
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: statusCode < 500 ? error.message : "Unable to retrieve interview history",
    });
  }
};

export const getInterviewStatsController = async (req, res) => {
  try {
    const result = await getInterviewStats({ userId: req.user._id });
    return res.status(200).json({ success: true, ...result });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve interview statistics",
    });
  }
};
