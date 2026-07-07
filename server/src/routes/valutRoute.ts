import express, { type RequestHandler } from "express";
import {
  login,
  addEntry,
  listEntries,
  deleteEntry,
  updateEntry,
  useEntry,
} from "../controllers/vaultController";
import { rateLimit } from "../middleware/ratelimit";

export const withRateLimit =
  (handler: RequestHandler): RequestHandler =>
  async (req, res, next) => {
    if (!rateLimit()) {
      return res.status(429).json({
        error: "Too many requests",
      });
    }

    return handler(req, res, next);
  };

export const vaultRoute = express.Router();

vaultRoute.post("/login", withRateLimit(login));
vaultRoute.post("/add", withRateLimit(addEntry));
vaultRoute.post("/list", withRateLimit(listEntries));
vaultRoute.post("/delete", withRateLimit(deleteEntry));
vaultRoute.post("/update", withRateLimit(updateEntry));
vaultRoute.post("/use", withRateLimit(useEntry));
