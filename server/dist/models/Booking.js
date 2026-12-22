import { Schema } from "mongoose";
import { model } from "mongoose";
import crypto from "crypto";
const BookingSchema = new Schema({
    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    restaurant: {
        type: Schema.Types.ObjectId,
        ref: "Restaurant",
        required: true
    },
    date: {
        type: Date,
        required: true
    },
    time: {
        type: String,
        required: true
    },
    guests: {
        type: Number,
        required: true,
        min: 1
    },
    occasion: {
        type: String,
        trim: true
    },
    specialRequests: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        enum: ["confirmed", "cancelled", "completed"],
        default: "confirmed"
    },
    bookingId: {
        type: String,
        unique: true
    }
}, {
    timestamps: true
});
BookingSchema.index({ restaurant: 1, status: 1, date: 1, time: 1 });
BookingSchema.index({ user: 1, createdAt: -1 });
// Auto-generate reference code on save
BookingSchema.pre("save", function () {
    if (!this.bookingId) {
        this.bookingId = `QD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    }
});
export const Booking = model("Booking", BookingSchema);
