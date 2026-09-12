const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getHospitalFeed,
  getIncidentDetail,
  updateIncidentStatus,
  registerHospital,
  getHospitalQueue,
  approveHospital,
  rejectHospital,
  getAdminStats,
  searchUsers,
} = require('../controllers/dashboardController');

// ─── PUBLIC (No Auth) ───────────────────────────────────────────────
// Hospital registration is public — any hospital can apply
router.post('/hospitals/register', registerHospital);

// ─── HOSPITAL PROTECTED ─────────────────────────────────────────────
router.get('/incidents/hospital/feed', authenticateToken, getHospitalFeed);
router.get('/incidents/:id', authenticateToken, getIncidentDetail);
router.patch('/incidents/:id/status', authenticateToken, updateIncidentStatus);

// ─── ADMIN PROTECTED ────────────────────────────────────────────────
// Simple role check middleware for admin-only routes
const requireAdmin = async (req, res, next) => {
  const { createClient } = require('@supabase/supabase-js');
  const supabase = require('../config/supabase');
  const { uid } = req.user;
  const { data: user } = await supabase.from('users').select('role').eq('firebase_uid', uid).single();
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access only' });
  }
  next();
};

router.get('/admin/hospitals', authenticateToken, requireAdmin, getHospitalQueue);
router.post('/admin/hospitals/:id/approve', authenticateToken, requireAdmin, approveHospital);
router.post('/admin/hospitals/:id/reject', authenticateToken, requireAdmin, rejectHospital);
router.get('/admin/stats', authenticateToken, requireAdmin, getAdminStats);
router.get('/admin/users', authenticateToken, requireAdmin, searchUsers);

module.exports = router;
