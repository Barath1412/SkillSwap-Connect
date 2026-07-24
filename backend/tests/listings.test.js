const request = require('supertest');
const app = require('../src/server');
const User = require('../src/models/User');
const Listing = require('../src/models/Listing');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

describe('Listings', () => {
  let authToken;
  let userId;

  beforeEach(async () => {
    await User.deleteMany({});
    await Listing.deleteMany({});

    // Create test user
    const hashedPassword = await bcrypt.hash('password123', 10);
    const user = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword
    });

    userId = user._id;
    authToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'test-secret');
  });

  describe('GET /api/listings', () => {
    it('should get all listings', async () => {
      // Create test listings
      await Listing.create([
        {
          title: 'Test Listing 1',
          description: 'Description 1',
          type: 'paid',
          price: 100,
          owner: userId
        },
        {
          title: 'Test Listing 2',
          description: 'Description 2',
          type: 'barter',
          owner: userId
        }
      ]);

      const response = await request(app)
        .get('/api/listings')
        .expect(200);

      expect(response.body.length).toBe(2);
    });

    it('should filter listings by type', async () => {
      await Listing.create([
        {
          title: 'Paid Listing',
          description: 'Description',
          type: 'paid',
          price: 100,
          owner: userId
        },
        {
          title: 'Barter Listing',
          description: 'Description',
          type: 'barter',
          owner: userId
        }
      ]);

      const response = await request(app)
        .get('/api/listings?type=paid')
        .expect(200);

      expect(response.body.length).toBe(1);
      expect(response.body[0].type).toBe('paid');
    });
  });

  describe('POST /api/listings', () => {
    it('should create a new listing with authentication', async () => {
      const listingData = {
        title: 'New Test Listing',
        description: 'Test description',
        type: 'paid',
        price: 150
      };

      const response = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${authToken}`)
        .send(listingData)
        .expect(201);

      expect(response.body.title).toBe(listingData.title);
      expect(response.body.owner).toBe(userId.toString());

      // Verify listing was created in database
      const listing = await Listing.findById(response.body._id);
      expect(listing).toBeTruthy();
      expect(listing.title).toBe(listingData.title);
    });

    it('should not create listing without authentication', async () => {
      const listingData = {
        title: 'New Test Listing',
        description: 'Test description',
        type: 'paid',
        price: 150
      };

      const response = await request(app)
        .post('/api/listings')
        .send(listingData)
        .expect(401);

      expect(response.body.message).toBe('No token, authorization denied');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body.message).toBeDefined();
    });
  });

  describe('GET /api/listings/:id', () => {
    it('should get a specific listing', async () => {
      const listing = await Listing.create({
        title: 'Test Listing',
        description: 'Test description',
        type: 'paid',
        price: 100,
        owner: userId
      });

      const response = await request(app)
        .get(`/api/listings/${listing._id}`)
        .expect(200);

      expect(response.body._id).toBe(listing._id.toString());
      expect(response.body.title).toBe('Test Listing');
    });

    it('should return 404 for non-existent listing', async () => {
      const fakeId = '507f1f77bcf86cd799439011';
      const response = await request(app)
        .get(`/api/listings/${fakeId}`)
        .expect(404);

      expect(response.body.message).toBe('Listing not found');
    });
  });

  describe('PUT /api/listings/:id', () => {
    it('should update a listing', async () => {
      const listing = await Listing.create({
        title: 'Original Title',
        description: 'Original description',
        type: 'paid',
        price: 100,
        owner: userId
      });

      const updateData = {
        title: 'Updated Title',
        price: 200
      };

      const response = await request(app)
        .put(`/api/listings/${listing._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.title).toBe('Updated Title');
      expect(response.body.price).toBe(200);

      // Verify in database
      const updatedListing = await Listing.findById(listing._id);
      expect(updatedListing.title).toBe('Updated Title');
    });

    it('should not update listing without authentication', async () => {
      const listing = await Listing.create({
        title: 'Test Listing',
        description: 'Test description',
        type: 'paid',
        price: 100,
        owner: userId
      });

      const response = await request(app)
        .put(`/api/listings/${listing._id}`)
        .send({ title: 'Updated Title' })
        .expect(401);

      expect(response.body.message).toBe('No token, authorization denied');
    });
  });

  describe('DELETE /api/listings/:id', () => {
    it('should delete a listing', async () => {
      const listing = await Listing.create({
        title: 'Test Listing',
        description: 'Test description',
        type: 'paid',
        price: 100,
        owner: userId
      });

      await request(app)
        .delete(`/api/listings/${listing._id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify listing was deleted
      const deletedListing = await Listing.findById(listing._id);
      expect(deletedListing).toBeNull();
    });

    it('should not delete listing without authentication', async () => {
      const listing = await Listing.create({
        title: 'Test Listing',
        description: 'Test description',
        type: 'paid',
        price: 100,
        owner: userId
      });

      const response = await request(app)
        .delete(`/api/listings/${listing._id}`)
        .expect(401);

      expect(response.body.message).toBe('No token, authorization denied');
    });
  });
});
