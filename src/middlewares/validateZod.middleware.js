import { sendResponse } from "../utils/sendResponse.js";

export const validateZod = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    req.validated = parsed;
    next();
  } catch (error) {
    if (error?.issues) {
      return sendResponse(
        res,
        400,
        "error",
        {
          errors: error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
        "Validation failed"
      );
    }

    return sendResponse(res, 500, "error", null, "Validation middleware error");
  }
};