import { Context } from 'hono';
import { ApiError, ApiResponse, Env, Variables } from '../types';

export const errorHandler = async (err: Error, c: Context<{ Bindings: Env; Variables: Variables }>) => {
  console.error('Error:', err);

  if (err instanceof ApiError) {
    const response: ApiResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    };
    return c.json(response, err.statusCode as any);
  }

  // Handle Zod validation errors
  if (err.name === 'ZodError') {
    const response: ApiResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: err,
      },
    };
    return c.json(response, 400);
  }

  // Generic error
  const response: ApiResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
      details: err.message,
    },
  };

  return c.json(response, 500);
};

export const notFoundHandler = (c: Context) => {
  const response: ApiResponse = {
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'The requested resource was not found',
    },
  };
  return c.json(response, 404);
};
