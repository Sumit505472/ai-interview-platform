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
    relevance: {
      type: Number,
      min: 0,
      max: 25,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "relevance must be an integer from 0 to 25",
      },
    },
    clarity: {
      type: Number,
      min: 0,
      max: 25,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "clarity must be an integer from 0 to 25",
      },
    },
    structure: {
      type: Number,
      min: 0,
      max: 25,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "structure must be an integer from 0 to 25",
      },
    },
    completeness: {
      type: Number,
      min: 0,
      max: 25,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "completeness must be an integer from 0 to 25",
      },
    },
    feedback: {
      type: String,
      trim: true,
      required: true,
    },
    strengths: {
      type: [String],
      default: [],
      required: true,
    },
    improvements: {
      type: [String],
      default: [],
      required: true,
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
