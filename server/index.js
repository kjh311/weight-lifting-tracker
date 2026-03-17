const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

app.use(cors());
app.use(express.json());
app.use(passport.initialize());

const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/weightlifter';
mongoose.connect(mongoURI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Models
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String },
  googleId: { type: String }
});
const User = mongoose.model('User', UserSchema);

const ExerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  muscleGroup: { type: String, required: true },
  targetReps: { type: Number, default: 10 },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});
const Exercise = mongoose.model('Exercise', ExerciseSchema);

const WorkoutSetSchema = new mongoose.Schema({
  exerciseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  weight: Number,
  reps: Number,
  date: { type: Date, default: Date.now }
});
const WorkoutSet = mongoose.model('WorkoutSet', WorkoutSetSchema);

const WorkoutSchema = new mongoose.Schema({
  name: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  exerciseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Exercise' }]
});
const Workout = mongoose.model('Workout', WorkoutSchema);

// Passport Google Config
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || 'DUMMY_ID',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'DUMMY_SECRET',
    callbackURL: "/api/auth/google/callback"
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      let user = await User.findOne({ googleId: profile.id });
      if (!user) {
        user = new User({
          name: profile.displayName,
          email: profile.emails[0].value,
          googleId: profile.id
        });
        await user.save();
      }
      return done(null, user);
    } catch (err) {
      return done(err, null);
    }
  }
));

// Middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword });
    await user.save();
    const token = jwt.sign({ id: user._id, name: user.name }, JWT_SECRET);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(400).json({ error: 'Registration failed. Email might already exist.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.password) return res.status(401).json({ error: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id, name: user.name }, JWT_SECRET);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Google Auth Routes
app.get('/api/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
app.get('/api/auth/google/callback', 
  passport.authenticate('google', { session: false }), 
  (req, res) => {
    const token = jwt.sign({ id: req.user._id, name: req.user.name }, JWT_SECRET);
    // Redirect back to frontend with token
    res.redirect(`http://localhost:5173/auth/callback?token=${token}&user=${JSON.stringify({id: req.user._id, name: req.user.name, email: req.user.email})}`);
  }
);

// Exercise & Workout Routes
app.get('/api/exercises', authMiddleware, async (req, res) => {
  const exercises = await Exercise.find({ userId: req.user.id });
  res.json(exercises);
});

app.post('/api/exercises', authMiddleware, async (req, res) => {
  const { name, muscleGroup, targetReps } = req.body;
  const exercise = new Exercise({ name, muscleGroup, targetReps, userId: req.user.id });
  await exercise.save();
  res.status(201).json(exercise);
});

app.get('/api/exercises/:id', authMiddleware, async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    const sets = await WorkoutSet.find({ exerciseId: req.params.id, userId: req.user.id }).sort({ date: 1 });
    
    // Recommendation Logic (lbs: 5lb steps)
    let recommendation = 0;
    let lastWeight = 0;
    if (sets.length > 0) {
      const lastSessionDate = sets[sets.length - 1].date.toDateString();
      const lastSessionSets = sets.filter(s => s.date.toDateString() === lastSessionDate);
      const avgReps = lastSessionSets.reduce((acc, s) => acc + s.reps, 0) / lastSessionSets.length;
      lastWeight = lastSessionSets[lastSessionSets.length - 1].weight;

      if (avgReps > exercise.targetReps) {
        recommendation = lastWeight + 5;
      } else if (avgReps < 6) {
        recommendation = Math.max(0, lastWeight - 5);
      } else {
        recommendation = lastWeight;
      }
    }

    res.json({ exercise, sets, recommendation, lastWeight });
  } catch (err) {
    res.status(404).json({ error: 'Exercise not found' });
  }
});

app.post('/api/sets', authMiddleware, async (req, res) => {
  const { exerciseId, weight, reps } = req.body;
  const set = new WorkoutSet({ exerciseId, weight, reps, userId: req.user.id });
  await set.save();
  res.status(201).json(set);
});

// Workouts
app.get('/api/workouts', authMiddleware, async (req, res) => {
  const workouts = await Workout.find({ userId: req.user.id }).populate('exerciseIds');
  res.json(workouts);
});

app.post('/api/workouts', authMiddleware, async (req, res) => {
  const { name, exerciseIds } = req.body;
  const workout = new Workout({ name, exerciseIds, userId: req.user.id });
  await workout.save();
  res.status(201).json(workout);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
