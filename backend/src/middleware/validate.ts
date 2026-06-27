import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodTypeAny } from "zod";
import { badRequest } from "../lib/http-error.js";

type Source = "body" | "query" | "params";

// Validates the chosen request part with a Zod schema and replaces it with the
// parsed (typed, coerced) value. Throws a 400 with field details on failure.
export function validate(schema: ZodTypeAny, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[source]);
      // query/params can be read-only getters on some Express versions; assign safely.
      Object.defineProperty(req, source, { value: parsed, writable: true, configurable: true });
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(
          badRequest(
            "Validation failed",
            err.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
          )
        );
      }
      next(err);
    }
  };
}
