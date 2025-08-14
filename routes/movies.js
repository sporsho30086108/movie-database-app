const express = require('express');
const Movie = require('../models/Movie');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Get all movies for logged-in user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const movies = await Movie.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(movies);
  } catch (error) {
    console.error('Error fetching movies:', error);
    res.status(500).json({ message: 'Error fetching movies' });
  }
});

// Get single movie
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const movie = await Movie.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });
    
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    
    res.json(movie);
  } catch (error) {
    console.error('Error fetching movie:', error);
    res.status(500).json({ message: 'Error fetching movie' });
  }
});

// Add new movie
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, genre, year, director, rating, description, poster } = req.body;
    
    const movie = new Movie({
      title,
      genre,
      year,
      director,
      rating,
      description,
      poster,
      userId: req.user._id
    });
    
    await movie.save();
    res.status(201).json(movie);
  } catch (error) {
    console.error('Error adding movie:', error);
    res.status(500).json({ message: 'Error adding movie' });
  }
});

// Update movie
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { title, genre, year, director, rating, description, poster } = req.body;
    
    const movie = await Movie.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title, genre, year, director, rating, description, poster },
      { new: true, runValidators: true }
    );
    
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    
    res.json(movie);
  } catch (error) {
    console.error('Error updating movie:', error);
    res.status(500).json({ message: 'Error updating movie' });
  }
});

// Delete movie
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const movie = await Movie.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user._id 
    });
    
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    
    res.json({ message: 'Movie deleted successfully' });
  } catch (error) {
    console.error('Error deleting movie:', error);
    res.status(500).json({ message: 'Error deleting movie' });
  }
});

module.exports = router;