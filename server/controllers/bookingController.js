const Booking = require("../models/Bookings.js");
const OTP = require("../models/OTP.js");
const Event = require("../models/Event.js");
const { sendOTPEmail, sendBookingEmail } = require("../utils/email");

const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

exports.sendBookingOTP = async (req, res) => {
  try {
    const otp = generateOTP();
    await OTP.findOneAndDelete({
      email: req.user.email,
      action: "event_booking",
    });
    await OTP.create({ email: req.user.email, otp, action: "event_booking" });
    await sendOTPEmail(req.user.email, otp, "event_booking");
    res.json({ message: "OTP sent to email" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error sending OTP", error: error.message });
  }
};

exports.bookEvent = async (req, res) => {
  try {
    const { eventId, otp } = req.body;
    // Validate OTP for the authenticated user and match the provided code
    const validOTP = await OTP.findOne({
      email: req.user.email,
      otp,
      action: "event_booking",
    });
    if (!validOTP) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    if (event.availableSeats <= 0) {
      return res.status(400).json({ message: "No seats available" });
    }
    const existingBooking = await Booking.findOne({
      user: req.user._id,
      event: eventId,
    });
    if (existingBooking && existingBooking.status !== "cancelled") {
      return res
        .status(400)
        .json({ error: "You have already booked this event." });
    }

    const booking = await Booking.create({
      userId: req.user._id,
      eventId,
      status: "pending",
      paymentStatus: "not_paid",
      amount: event.ticketPrice,
    });
    // Remove the consumed OTP
    await OTP.deleteOne({ _id: validOTP._id });
    res.status(201).json({
      message: "Booking created. Please check your email for confirmation.",
      booking,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error booking event", error: error.message });
  }
};

exports.confirmBooking = async (req, res) => {
  try {
    const paymentStatus = req.body.paymentStatus;

    const booking = await Booking.findById(req.params.id)
      .populate("userId")
      .populate("eventId");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status === "confirmed") {
      return res.status(400).json({ message: "Booking already confirmed" });
    }
    const event = await Event.findById(booking.eventId._id);
    if (event.availableSeats <= 0) {
      return res.status(400).json({ message: "No seats available" });
    }
    booking.status = "confirmed";
    if (paymentStatus) {
      booking.paymentStatus = paymentStatus;
    }
    await booking.save();
    event.availableSeats -= 1;
    await event.save();
    await sendBookingEmail(req.user.email, event.title, booking._id);
    res.json({ message: "Booking confirmed" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ userId: req.user._id })
    .populate("eventId")
    .populate("userId");
  res.json(bookings);
};

exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return res.status(404).json({ message: "Booking not found" });
  }

  if (booking.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Unauthorized" });
  }
  const wasConfirmed = booking.status === "confirmed";
  booking.status = "cancelled";
  await booking.save();
  if (wasConfirmed) {
    const event = await Event.findById(booking.eventId._id);
    event.availableSeats += 1;
    await event.save();
  }
  return res.json({ message: "Booking cancelled" });
};
