import mongoose from "mongoose"

const DBConnection = async () => {
    const connection = await mongoose.connect(process.env.MONGO_URI)
    console.log("MongoDB Connected")
    return connection
}

export default DBConnection
