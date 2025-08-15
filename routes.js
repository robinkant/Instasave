import express from 'express';
import { getInstaMedia, downloadMedia } from './controller.js';
// import rateLimit from 'express-rate-limit';

// const downloadLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100 // limit each IP to 100 requests per windowMs
// });
const router = express.Router();

router.get('/getMedia', getInstaMedia);
router.get('/download', downloadMedia);

export default router;