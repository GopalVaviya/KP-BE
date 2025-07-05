import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3003;

// Middleware
app.use(cors({
  origin: true, // Allow requests from any origin
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/kpsolar';

// Enhanced MongoDB connection with better error handling
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    console.error('💡 Make sure your .env file has the correct MONGODB_URI');
    if (MONGODB_URI.includes('<cluster-name>')) {
      console.error('🚨 DETECTED: You still have placeholder values in your .env file!');
      console.error('📝 Please replace <username>, <password>, and <cluster-name> with your actual MongoDB Atlas credentials');
    }
    // Don't exit in development, continue with local fallback
    console.log('🔄 Continuing without database connection...');
  });

// Handle MongoDB connection events
mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 MongoDB reconnected');
});

// MongoDB Schemas

// Models
const adsSchema = new mongoose.Schema({
  name: { type: String, required: true, default: 'main-ad' },
  image: { type: String, required: true }, // Base64 encoded image
  uploadedAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, default: 'admin' },
  email: { type: String, required: true, default: 'admin@kpsolar.com' },
  password: { type: String, required: true, default: 'kpsolar2024' },
  role: { type: String, required: true, default: 'admin' },
  lastLogin: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const solarBatterySchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  capacity: { type: String, required: true },
  image: { type: String, required: true }, // Base64 encoded image
  warranty: { type: String, required: true },
  efficiency: { type: String, required: true },
  cycles: { type: String, required: true },
  priceFrom: { type: String, required: true },
  features: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Ads = mongoose.model('Ads', adsSchema);
const User = mongoose.model('User', userSchema);
const SolarBattery = mongoose.model('SolarBattery', solarBatterySchema);
import solarPackageRoutes from './src/routes/solarPackageRoutes.js';

// Routes
app.use('/api/solar-packages', solarPackageRoutes);


// Health check
app.get('/', (req, res) => {
  res.json({ 
    message: 'KP Solar API is running!', 
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

app.get('/api', async (req, res) => {
  try {
    console.log("work")
    return res.json({ message: "working"});
  } catch (error) {
    console.log(`ERROR FROM INDEX >>>>>> ${error}`);
  }
});

// Admin Dashboard Stats
app.get('/api/admin/stats', async (req, res) => {
  try {
    const [totalQuotes, newQuotes, totalContacts, newContacts] = await Promise.all([
      Quote.countDocuments(),
      Quote.countDocuments({ status: 'new' }),
      Contact.countDocuments(),
      Contact.countDocuments({ status: 'new' })
    ]);
    
    const recentQuotes = await Quote.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('personalInfo.firstName personalInfo.lastName createdAt status');
    
    res.json({
      stats: {
        totalQuotes,
        newQuotes,
        totalContacts,
        newContacts
      },
      recentQuotes
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch admin statistics' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// User Management Routes
app.get('/api/user', async (req, res) => {
  try {
    let user = await User.findOne({ username: 'admin' });
    if (!user) {
      // Create default admin user if not exists
      user = new User({
        username: 'admin',
        email: 'admin@kpsolar.com',
        password: 'kpsolar2024',
        role: 'admin'
      });
      await user.save();
    }

    // Return user without password
    const { password, ...userWithoutPassword } = user.toObject();
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.post('/api/user/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    let user = await User.findOne({ username: 'admin' });
    if (!user) {
      // Create default admin user if not exists
      user = new User({
        username: 'admin',
        email: 'admin@kpsolar.com',
        password: 'kpsolar2024',
        role: 'admin'
      });
      await user.save();
    }

    // Simple password check (in production, use bcrypt)
    if (username === user.username && password === user.password) {
      // Update last login
      user.lastLogin = new Date();
      await user.save();

      // Create session token (60 minutes = 3600000 ms)
      const sessionExpiry = new Date(Date.now() + 60 * 60 * 1000);

      res.json({
        success: true,
        message: 'Login successful',
        sessionExpiry: sessionExpiry.toISOString(),
        user: {
          username: user.username,
          role: user.role,
          lastLogin: user.lastLogin
        }
      });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Session validation endpoint
app.post('/api/user/validate-session', async (req, res) => {
  try {
    const { sessionExpiry } = req.body;

    if (!sessionExpiry) {
      return res.status(400).json({ error: 'Session expiry is required' });
    }

    const now = new Date();
    const expiry = new Date(sessionExpiry);

    if (now > expiry) {
      return res.status(401).json({ error: 'Session expired' });
    }

    res.json({
      success: true,
      message: 'Session is valid',
      remainingTime: Math.floor((expiry - now) / 1000) // seconds remaining
    });
  } catch (error) {
    console.error('Error validating session:', error);
    res.status(500).json({ error: 'Session validation failed' });
  }
});

app.put('/api/user/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    let user = await User.findOne({ username: 'admin' });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    if (currentPassword !== user.password) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Update password
    user.password = newPassword;
    user.updatedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (error) {
    console.error('Error updating password:', error);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

app.put('/api/user/profile', async (req, res) => {
  try {
    const { email, currentPassword } = req.body;

    if (!email || !currentPassword) {
      return res.status(400).json({ error: 'Email and current password are required' });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    let user = await User.findOne({ username: 'admin' });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    if (currentPassword !== user.password) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Update email
    user.email = email;
    user.updatedAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Email updated successfully',
      user: {
        username: user.username,
        email: user.email,
        role: user.role,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Solar Battery Routes
app.get('/api/solar-batteries', async (req, res) => {
  try {
    const batteries = await SolarBattery.find().sort({ createdAt: -1 });
    res.json(batteries);
  } catch (error) {
    console.error('Error fetching solar batteries:', error);
    res.status(500).json({ error: 'Failed to fetch solar batteries' });
  }
});

app.get('/api/solar-batteries/:id', async (req, res) => {
  try {
    const battery = await SolarBattery.findById(req.params.id);
    if (!battery) {
      return res.status(404).json({ error: 'Solar battery not found' });
    }
    res.json(battery);
  } catch (error) {
    console.error('Error fetching solar battery:', error);
    res.status(500).json({ error: 'Failed to fetch solar battery' });
  }
});

app.post('/api/solar-batteries', async (req, res) => {
  try {
    const { name, description, capacity, image, warranty, efficiency, cycles, priceFrom, features } = req.body;

    if (!name || !description || !capacity || !image || !warranty || !efficiency || !cycles || !priceFrom) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    const battery = new SolarBattery({
      name,
      description,
      capacity,
      image,
      warranty,
      efficiency,
      cycles,
      priceFrom,
      features: features || []
    });

    await battery.save();
    res.status(201).json({ message: 'Solar battery created successfully', battery });
  } catch (error) {
    console.error('Error creating solar battery:', error);
    res.status(500).json({ error: 'Failed to create solar battery' });
  }
});

app.put('/api/solar-batteries/:id', async (req, res) => {
  try {
    const { name, description, capacity, image, warranty, efficiency, cycles, priceFrom, features } = req.body;

    const battery = await SolarBattery.findByIdAndUpdate(
      req.params.id,
      {
        name,
        description,
        capacity,
        image,
        warranty,
        efficiency,
        cycles,
        priceFrom,
        features: features || [],
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );

    if (!battery) {
      return res.status(404).json({ error: 'Solar battery not found' });
    }

    res.json({ message: 'Solar battery updated successfully', battery });
  } catch (error) {
    console.error('Error updating solar battery:', error);
    res.status(500).json({ error: 'Failed to update solar battery' });
  }
});

app.delete('/api/solar-batteries/:id', async (req, res) => {
  try {
    const battery = await SolarBattery.findByIdAndDelete(req.params.id);
    if (!battery) {
      return res.status(404).json({ error: 'Solar battery not found' });
    }
    res.json({ message: 'Solar battery deleted successfully' });
  } catch (error) {
    console.error('Error deleting solar battery:', error);
    res.status(500).json({ error: 'Failed to delete solar battery' });
  }
});

// Ads Routes
app.get('/api/ads', async (req, res) => {
  try {
    let ad = await Ads.findOne({ name: 'main-ad' });
    if (!ad) {
      // Return null if no ad exists
      return res.json(null);
    }
    res.json(ad);
  } catch (error) {
    console.error('Error fetching ad:', error);
    res.status(500).json({ error: 'Failed to fetch ad' });
  }
});

app.post('/api/ads', async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: 'Image is required' });
    }

    // Check if ad already exists
    let ad = await Ads.findOne({ name: 'main-ad' });

    if (ad) {
      // Update existing ad
      ad.image = image;
      ad.updatedAt = new Date();
      await ad.save();
      res.json({ message: 'Ad updated successfully', ad });
    } else {
      // Create new ad
      ad = new Ads({
        name: 'main-ad',
        image: image
      });
      await ad.save();
      res.status(201).json({ message: 'Ad created successfully', ad });
    }
  } catch (error) {
    console.error('Error saving ad:', error);
    res.status(500).json({ error: 'Failed to save ad' });
  }
});



// 404 handler - MUST be last
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
  console.log(`📊 API endpoints available at http://localhost:${port}/api`);
});

export default app;
