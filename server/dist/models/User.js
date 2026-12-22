import { Schema } from "mongoose";
import { model } from "mongoose";
const UserSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    phone: {
        type: String,
        trim: true,
        minlength: 10,
    },
    role: {
        type: String,
        enum: ["user", "admin", "owner"],
        default: "user"
    }
}, {
    timestamps: true
});
//remove password when converting to JSON
UserSchema.set("toJSON", {
    transform: function (doc, ret) {
        delete ret.password;
        return ret;
    }
});
export const User = model("User", UserSchema);
