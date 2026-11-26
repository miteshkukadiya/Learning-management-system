const express = require('express');
const router = express.Router();
const {
  generateCertificate,
  getMyCertificates,
  getCertificate,
  verifyCertificate,
} = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');

router.get('/my-certificates', protect, getMyCertificates);
router.get('/verify/:certificateId', verifyCertificate);
router.get('/:certificateId', protect, getCertificate);
router.post('/generate/:courseId', protect, generateCertificate);

module.exports = router;
