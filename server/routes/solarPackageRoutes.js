import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();

// Solar Package Schema - Updated to match actual MongoDB structure
const solarPackageSchema = new mongoose.Schema({
  size: { type: String, required: true },
  price: { type: String, required: true },
  originalPrice: { type: String, required: true },
  savings: { type: String, required: true },
  panels: { type: String, required: true },
  inverter: { type: String, required: true },
  dailyGeneration: { type: String, required: true },
  annualGeneration: { type: String, required: true },
  payback: { type: String, required: true },
  roofSpace: { type: String, required: true },
  co2Reduction: { type: String, required: true },
  description: { type: String, required: true },
  suitableFor: [{ type: String }],

  included: [{ type: String }],
  image: { type: String }, // Optional: if you want to store an image for the package
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const SolarPackage = mongoose.model('SolarPackage', solarPackageSchema);

// GET all solar packages
router.get('/', async (req, res) => {
  try {
    const packages = await SolarPackage.find();
    res.json(packages);
  } catch (error) {
    console.error('Error fetching solar packages:', error);
    res.status(500).json({ error: 'Failed to fetch solar packages' });
  }
});

// GET a single solar package by ID
router.get('/:id', async (req, res) => {
  try {
    const packageItem = await SolarPackage.findById(req.params.id);
    if (!packageItem) {
      return res.status(404).json({ error: 'Solar package not found' });
    }
    res.json(packageItem);
  } catch (error) {
    console.error('Error fetching solar package:', error);
    res.status(500).json({ error: 'Failed to fetch solar package' });
  }
});

// POST a new solar package
router.post('/', async (req, res) => {
  try {
    const {
      size,
      price,
      originalPrice,
      savings,
      panels,
      inverter,
      dailyGeneration,
      annualGeneration,
      payback,
      roofSpace,
      co2Reduction,
      description,
      suitableFor,
      included,
      image
    } = req.body;

    if (!size || !price || !originalPrice || !savings || !panels || !inverter || !dailyGeneration || !annualGeneration || !payback || !roofSpace || !co2Reduction || !description || !suitableFor) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    const newPackage = new SolarPackage({
      size,
      price,
      originalPrice,
      savings,
      panels,
      inverter,
      dailyGeneration,
      annualGeneration,
      payback,
      roofSpace,
      co2Reduction,
      description,
      suitableFor,
      included: included || [],
      image
    });

    await newPackage.save();
    res.status(201).json({ message: 'Solar package created successfully', package: newPackage });
  } catch (error) {
    console.error('Error creating solar package:', error);
    res.status(500).json({ error: 'Failed to create solar package' });
  }
});

// PUT (update) a solar package by ID
router.put('/:id', async (req, res) => {
  try {
    const {
      size,
      price,
      originalPrice,
      savings,
      panels,
      inverter,
      dailyGeneration,
      annualGeneration,
      payback,
      roofSpace,
      co2Reduction,
      description,
      suitableFor,
      included,
      image
    } = req.body;

    const updatedPackage = await SolarPackage.findByIdAndUpdate(
      req.params.id,
      {
        size,
        price,
        originalPrice,
        savings,
        panels,
        inverter,
        dailyGeneration,
        annualGeneration,
        payback,
        roofSpace,
        co2Reduction,
        description,
        suitableFor,
        included: included || [],
        image,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );

    if (!updatedPackage) {
      return res.status(404).json({ error: 'Solar package not found' });
    }

    res.json({ message: 'Solar package updated successfully', package: updatedPackage });
  } catch (error) {
    console.error('Error updating solar package:', error);
    res.status(500).json({ error: 'Failed to update solar package' });
  }
});

// DELETE a solar package by ID
router.delete('/:id', async (req, res) => {
  try {
    const deletedPackage = await SolarPackage.findByIdAndDelete(req.params.id);
    if (!deletedPackage) {
      return res.status(404).json({ error: 'Solar package not found' });
    }
    res.json({ message: 'Solar package deleted successfully' });
  } catch (error) {
    console.error('Error deleting solar package:', error);
    res.status(500).json({ error: 'Failed to delete solar package' });
  }
});

export default router;
