import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resume",
      default: null,
    },
    type: {
      type: String,
      enum: ["HR", "TECHNICAL"],
      default: "HR",
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["EASY", "MEDIUM", "HARD"],
      required: true,
    },
    totalQuestions: {
      type: Number,
      min: 1,
      max: 15,
      validate: {
        validator: Number.isInteger,
        message: "totalQuestions must be an integer",
      },
      required: true,
    },
    currentQuestionIndex: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ["IN_PROGRESS", "COMPLETED", "ABANDONED"],
      default: "IN_PROGRESS",
      required: true,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

interviewSchema.index({ user: 1, startedAt: -1 });
interviewSchema.index({ user: 1, status: 1 });
interviewSchema.index({ user: 1, createdAt: -1, _id: -1 });

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
