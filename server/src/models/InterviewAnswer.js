import mongoose from "mongoose";

const interviewAnswerSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      required: true,
      index: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewQuestion",
      required: true,
    },
    answer: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
    relevance: { type: Number },
    clarity: { type: Number },
    structure: { type: Number },
    completeness: { type: Number },
    feedback: {
      type: String,
      trim: true,
    },
    strengths: {
      type: [String],
      default: [],
    },
    improvements: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true },
);

interviewAnswerSchema.index({ question: 1 }, { unique: true });

const InterviewAnswer = mongoose.model(
  "InterviewAnswer",
  interviewAnswerSchema,
);

export default InterviewAnswer;
