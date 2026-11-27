import express from "express"
import cookieParser from "cookie-parser"
import mongoose from "mongoose"
import authRoutes from "../src/routes/auth.routes.js"
import resumeRoutes from "../src/routes/resume.routes.js"
import resumeAnalysisRoutes from "../src/routes/resumeAnalysis.routes.js"
import interviewRoutes from "../src/routes/interview.routes.js"
import cors from "cors"

const app=express()



app.use(cors({
origin: "http://localhost:5173",
credentials: true,

}))

app.use(express.json())
app.use(cookieParser())

app.get("/api/health", (_req, res) => {
    return res.status(200).json({ success: true, status: "ok" })
})

app.get("/api/ready", (_req, res) => {
    const ready = mongoose.connection.readyState === 1
    return res.status(ready ? 200 : 503).json({
        success: ready,
        status: ready ? "ready" : "not_ready",
    })
})





//routes
app.use("/api/auth", authRoutes)
app.use("/api/resume", resumeRoutes)
app.use("/api/resume", resumeAnalysisRoutes)
app.use("/api/interviews", interviewRoutes)

app.use((error, _req, res, _next) => {
    if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ success: false, message: "Resume file must be 5 MB or smaller" })
    }

    if (error.message === "Only PDF files are allowed" || error.code?.startsWith("LIMIT_")) {
        return res.status(400).json({ success: false, message: error.message })
    }

    console.error("Request failed:", error)
    return res.status(500).json({ success: false, message: "Internal server error" })
})

export default app;

