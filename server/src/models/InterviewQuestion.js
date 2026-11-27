import mongoose from "mongoose";

const interviewQuestionSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Interview",
      required: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    order: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "order must be an integer",
      },
    },
    status: {
      type: String,
      enum: ["PENDING", "ANSWERED"],
      default: "PENDING",
      required: true,
    },
  },
  { timestamps: true },
);

interviewQuestionSchema.index({ interview: 1, order: 1 }, { unique: true });

const InterviewQuestion = mongoose.model(
  "InterviewQuestion",
  interviewQuestionSchema,
);

export default InterviewQuestion;
