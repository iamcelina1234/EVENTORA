const Booking = require("../models/Bookings");
const OTP = require("../models/OTP.js");
const Event = require("../models/Event.js");
const {sendOTPEmail,sendBookingEmail} = require("../utils/email.js");

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

exports.sendBookingOTP = async (req, res) => {
    try {
        const opt = generateOTP();

        await OTP.findOneAndDelete({
            email: req.user.email,
            action: "event_booking"
        });

        await OTP.create({
            email: req.user.email,
            otp: opt,
            action: "event_booking"
        });

        console.log("Booking OTP:", opt);

        await sendOTPEmail(
            req.user.email,
            opt,
            "event_booking"
        );

        res.json({ message: "OTP sent successfully" });

    } catch (error) {
        console.error("Booking OTP Error:", error);
        res.status(500).json({ message: error.message });
    }
};

exports.bookEvent = async (req,res) => {
    const {eventId,otp} = req.body;

    const otpRecord = await OTP.findOne({email:req.user.email,otp,action:"event_booking"});
    if(!otpRecord){
        return res.status(400).json({message:"Invalid OTP"});
    }
    const event = await Event.findById(eventId);
    if(!event){
        return res.status(404).json({message:"Event not found"});
    }
    if(event.totalSeats <= 0){
        return res.status(400).json({message:"No seats available"});
    }
    const existingBooking = await Booking.findOne({
    userId: req.user._id,
    eventId
});
    if(existingBooking){
        return res.status(400).json({message:"You have already booked this event"});
    }

    const booking = await Booking.create({
        userId:req.user._id,
        eventId,
        status:"pending",
        paymentStatus:"non_paid",
        amount:event.ticketPrice
    });
    await OTP.deleteMany({email:req.user.email,action:"event_booking"});
    res.status(201).json({message:"Booking created successfully.Please check your email for OTP",booking});
}

exports.confirmBooking = async (req, res) => {
    try {
        const { paymentStatus } = req.body;

        if (!['paid', 'non_paid'].includes(paymentStatus)) {
            return res.status(400).json({ error: "Invalid payment status" });
        }

        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ message: "Booking not found" });
        }

        if (booking.status === 'confirmed') {
            return res.status(400).json({ message: "Booking is already confirmed" });
        }

        const event = await Event.findById(booking.eventId);

        if (!event) {
            return res.status(404).json({ message: "Event not found" });
        }

        if (event.availableSeats <= 0) {
            return res.status(400).json({ error: "No available seats" });
        }

        const User = require("../models/User");
        const bookingUser = await User.findById(booking.userId);

        if (!bookingUser) {
            return res.status(404).json({ message: "Booking user not found" });
        }

        booking.status = 'confirmed';
        booking.paymentStatus = paymentStatus;
        await booking.save();

        event.availableSeats -= 1;
        await event.save();

        // Email failure should not undo booking confirmation
        try {
            await sendBookingEmail(
                bookingUser.email,
                bookingUser.name,
                event.title
            );
        } catch (emailError) {
            console.log("Booking email failed:", emailError.message);
        }

        res.json({ message: "Booking confirmed successfully" });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getMyBookings = async (req,res) => {
    const bookings = await Booking.find({userId:req.user._id}).populate('eventId');
    res.json(bookings);
}   
exports.getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate('userId', 'name email')
            .populate('eventId');

        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        // Allow booking owner or admin
        if (
            booking.userId.toString() !== req.user._id.toString() &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                message: "You are not authorized to cancel this booking"
            });
        }

        // Check original status before deleting
        if (booking.status === 'confirmed') {
            const event = await Event.findById(booking.eventId);

            if (event) {
                event.availableSeats += 1;
                await event.save();
            }
        }

        await Booking.findByIdAndDelete(req.params.id);

        res.json({
            message: "Booking cancelled successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

exports.getRevenue = async (req, res) => {
    try {
        const result = await Booking.aggregate([
            {
                $match: {
                    status: "confirmed",
                    paymentStatus: "paid"
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$amount" },
                    paidBookings: { $sum: 1 }
                }
            }
        ]);

        res.json({
            totalRevenue: result[0]?.totalRevenue || 0,
            paidBookings: result[0]?.paidBookings || 0
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
