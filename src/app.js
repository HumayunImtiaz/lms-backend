import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import inviteRoutes from "./routes/invite.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import errorMiddleware from "./middlewares/error.middleware.js";


import morgan from "morgan";

const app = express();


app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({ ok: true, service: "lms-backend", time: new Date().toISOString() });
});
app.use("/api/auth", authRoutes);

app.use("/api/invites", inviteRoutes);
app.use("/api/admin", adminRoutes);

app.use(errorMiddleware);


export default app;
