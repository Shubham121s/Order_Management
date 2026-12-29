const errorHandler = (err, req, res, next) => {
  // Invalid Mongo ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid order ID format' });
  }

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error' : err.message;

  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({ error: message });
};

module.exports = errorHandler;