require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const walletRoutes = require('./routes/walletRoutes');

const app = express();
app.use(express.json());

app.use('/api/wallet', walletRoutes);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => console.error('MongoDB connection error:', err));
