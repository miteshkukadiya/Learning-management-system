const express = require('express');
const router = express.Router();
const {
  getStats,
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  updateInstructorStatus,
  getAllCourses,
  updateCourseStatus,
  getRevenueData,
  getRecentActivity,
  getCategories,
  createCategory,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.use(authorize('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/users/:id', getUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.put('/instructors/:id/status', updateInstructorStatus);
router.get('/courses', getAllCourses);
router.put('/courses/:id/status', updateCourseStatus);
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.get('/revenue', getRevenueData);
router.get('/activity', getRecentActivity);

module.exports = router;
