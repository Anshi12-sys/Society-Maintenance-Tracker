import { body } from 'express-validator';

export const registerValidator = [
  body('name')
    .notEmpty()
    .withMessage('Name is required')
    .trim(),
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .optional()
    .isIn(['resident', 'admin', 'staff'])
    .withMessage('Invalid role selected'),
  body('phone')
    .optional()
    .trim(),
  body('flatNumber')
    .custom((value, { req }) => {
      // If role is resident (default role is resident if not provided), flat number is required
      const role = req.body.role || 'resident';
      if (role === 'resident' && (!value || value.trim() === '')) {
        throw new Error('Flat number is required for residents');
      }
      return true;
    })
    .trim(),
];

export const loginValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

export const resetPasswordValidator = [
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
];
