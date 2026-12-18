import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

/**
 * Validate a Mongo ObjectId string and throw a consistent 400 AppError if malformed.
 */
export function assertValidObjectId(value, label = 'id') {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError(`Invalid ${label}: "${value}" is not a valid ObjectId`, 400);
  }
}

/**
 * Express middleware ensuring :id (or specified param) is a valid Mongo ObjectId.
 */
export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    try {
      assertValidObjectId(req.params[paramName], paramName);
      return next();
    } catch (err) {
      return next(err);
    }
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
