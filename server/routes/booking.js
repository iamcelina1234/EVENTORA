const express = require("express");
const router = express.Router();
const {protect,admin} = require('../middleware/auth');
const {bookEvent,sendBookingOTP,getMyBookings,confirmBooking,cancelBooking,getAllBookings} = require('../controllers/bookingController');


router.post('/',protect,bookEvent);
router.post('/send-otp',protect,sendBookingOTP);
router.get('/my',protect,getMyBookings);
router.put('/:id/confirm',protect,admin,confirmBooking);
router.delete('/:id',protect,cancelBooking);
router.get('/all', protect, admin, getAllBookings);

module.exports = router;
