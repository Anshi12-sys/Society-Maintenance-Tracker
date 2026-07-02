import express from 'express';
import {
  register,
  login,
  logout,
  verifyEmail,
  forgotPassword,
  resetPassword,
  refreshToken,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import {
  registerValidator,
  loginValidator,
  resetPasswordValidator,
} from '../validators/authValidator.js';
import validate from '../middlewares/validate.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.post('/logout', protect, logout);
router.get('/verify-email', verifyEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPasswordValidator, validate, resetPassword);
router.post('/refresh-token', refreshToken);

router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);

export default router;
