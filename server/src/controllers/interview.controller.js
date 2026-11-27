import { startHrInterview, submitHRAnswer } from "../services/interview.service.js";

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
