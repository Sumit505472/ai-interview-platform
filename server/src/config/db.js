import mongoose from "mongoose"

const DBConnection = async () => mongoose.connect(process.env.MONGO_URI)

export default DBConnection
