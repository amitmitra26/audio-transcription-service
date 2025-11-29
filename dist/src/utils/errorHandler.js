export const errorHandler = (err, _req, res, _next) => {
    console.error('Unhandled error:', err);
    return res.status(500).json({ message: 'Internal server error' });
};
