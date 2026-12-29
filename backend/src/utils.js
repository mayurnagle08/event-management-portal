import crypto from 'node:crypto';
export const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
export const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
