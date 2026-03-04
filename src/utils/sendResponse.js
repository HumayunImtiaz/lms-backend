export const sendResponse = (res, statusCode, status, data, message) => {
  return res.status(statusCode).json({
    statusCode,
    status,        // "success" | "error"
    data: data ?? null,
    message,
  });
};