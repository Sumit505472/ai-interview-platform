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
  const server = application.listen(port)
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off("listening", onListening)
      reject(error)
    }
    const onListening = () => {
      server.off("error", onError)
      console.log(`Server running on port ${port}`)
      resolve(server)
    }
    server.once("listening", onListening)
    server.once("error", onError)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer().catch((error) => {
    console.error(describeStartupError(error))
    process.exitCode = 1
  })
}

function describeStartupError(error) {
  const code = error?.code
  const errorName = error?.name

  if (code === "EADDRINUSE") {
    return "Server startup failed: the HTTP port is already in use. Stop the other process or configure a different PORT."
  }
  if (code === "EACCES" || code === "ERR_SOCKET_BAD_PORT") {
    return "Server startup failed: the HTTP port could not be opened. Check the PORT configuration and process permissions."
  }
  if (code === "ENOTFOUND" || error?.cause?.code === "ENOTFOUND" || errorName === "MongoServerSelectionError") {
    return "Server startup failed: MongoDB could not be reached. Check database availability, network/DNS access, and connection configuration."
  }
  if (error?.syscall === "listen") {
    return "Server startup failed: the HTTP server could not bind to its configured port. Check the PORT configuration."
  }
  return "Server startup failed: the database connection could not be established. Check database availability and connection configuration."
}
