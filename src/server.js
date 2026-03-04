import app from "./app.js";
import env from "./config/env.js";
import connectDB from "./config/db.js";

async function start() {
  try {
    await connectDB();

    const port = Number(env.PORT);
    app.listen(port, () => {
      console.log(` Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error("Startup error:", err.message);
   
  }
}

start();
