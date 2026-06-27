import { Router } from "express";
import authRoutes from "./auth.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import modesRoutes from "./modes.routes.js";
import blocksRoutes from "./blocks.routes.js";
import distractionsRoutes from "./distractions.routes.js";
import athleteRoutes from "./athlete.routes.js";
import reviewsRoutes from "./reviews.routes.js";
import settingsRoutes from "./settings.routes.js";

const api = Router();

api.get("/health", (_req, res) => res.json({ status: "ok", service: "harness-api" }));

api.use("/auth", authRoutes);
api.use("/dashboard", dashboardRoutes);
api.use("/modes", modesRoutes);
api.use("/blocks", blocksRoutes);
api.use("/distractions", distractionsRoutes);
api.use("/athlete", athleteRoutes);
api.use("/reviews", reviewsRoutes);
api.use("/settings", settingsRoutes);

export default api;
