// middleware/auth.js
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/user.js';

const authMiddleware = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: No token' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.SECRET_KEY);
  } catch {
    return res.status(401).json({ success: false, error: 'Unauthorized: Invalid token' });
  }

  if (!decoded || typeof decoded !== 'object' || !mongoose.isValidObjectId(decoded.id)) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Invalid token' });
  }

  let user;
  try {
    user = await User.findById(decoded.id).select("-password");
  } catch {
    return res.status(500).json({ success: false, error: 'Unable to authenticate user' });
  }

  if (!user) {
    return res.status(401).json({ success: false, error: "User not found" });
  }

  req.user = user;
  return next();
};

export default authMiddleware;
