const sendResponse = (res, statusCode, data = null, message = 'Success', pagination = null) => {
  const response = {
    success: statusCode >= 200 && statusCode < 300,
    data,
    message,
    error_code: null,
    pagination,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(response);
};

const sendError = (res, statusCode, message, errorCode = null) => {
  return res.status(statusCode).json({
    success: false,
    data: null,
    message,
    error_code: errorCode,
    timestamp: new Date().toISOString(),
  });
};

module.exports = { sendResponse, sendError };
