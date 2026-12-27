import mongoose from 'mongoose';

export async function connectToDatabase() {
  // REMOVE the || 'mongodb://127.0.0.1...' fallback
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.error("❌ ERROR: MONGO_URI is not defined in environment variables.");
    process.exit(1); // Stop the server so you know exactly what failed
  }

  mongoose.set('strictQuery', true);
  
  try {
    await mongoose.connect(mongoUri, {
      autoIndex: true,
    });
    console.log("✅ Connected to MongoDB successfully");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    throw error;
  }
}
