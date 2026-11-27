import "dotenv/config"
import { pathToFileURL } from "node:url"
import app from "./app.js"
import DBConnection from "./config/db.js"

export const startServer = async ({
  connect = DBConnection,
  application = app,
  port = process.env.PORT || 5000,
} = {}) => {
  await connect()
  return application.listen(port, () => {
    console.log(`Server running on port ${port}`)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch(() => {
    console.error("Server startup failed; check database availability and server port configuration.")
    process.exitCode = 1
  })
}
