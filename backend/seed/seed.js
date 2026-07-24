require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'skillswap' });
  await User.deleteMany({});
  await Listing.deleteMany({});

  const pw = await bcrypt.hash('password123', 10);
  const alice = await User.create({ name: 'Alice', email: 'alice@example.com', passwordHash: pw, skills: ['design','figma'] });
  const bob = await User.create({ name: 'Bob', email: 'bob@example.com', passwordHash: pw, skills: ['javascript','react'] });

  await Listing.create([
    { title: 'Landing Page Design', description: 'I will design a responsive landing page', type: 'paid', price: 50, owner: alice._id, skillsOffered: ['design'], skillsWanted: [] },
    { title: 'React Tutoring (2h)', description: 'Barter for design help', type: 'barter', price: 0, owner: bob._id, skillsOffered: ['react'], skillsWanted: ['design'] },
    { title: 'Logo Creation', description: 'Earn platform credits', type: 'credit', price: 10, owner: alice._id, skillsOffered: ['logo'], skillsWanted: [] },
  ]);

  console.log('✅ Seeded users (alice/bob) and listings.');
  await mongoose.disconnect();
}
run().catch(console.error);
