import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

/**
 * Express middleware ensuring :id (or specified param) is a valid Mongo ObjectId.
 */
export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName}: "${value}" is not a valid ObjectId`, 400));
    }
    return next();
  };
}

/**
 * Pick only allowed keys from an object to prevent mass-assignment.
 */
export function pickAllowed(source, allowedKeys) {
  const result = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

/**
 * Escape special regex characters in user search strings before passing to Mongo $regex.
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
